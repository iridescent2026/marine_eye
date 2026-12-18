import * as Cesium from 'cesium';

// 借鉴 cambecc/earth 的粒子流思路：粒子沿矢量场平流，用 Canvas 2D 的
// destination-in 累积淡出留下细长拖尾，表现方向与强度。粒子存地理坐标，
// 每帧经 SceneTransforms 投影到屏幕 Canvas 叠加层绘制，适配 Cesium 3D 球。
//
// 与 earth 对齐的三点：1px 细线、destination-in 长拖尾、恒定屏幕流速
// （把地理速度换算成屏幕像素/秒，避免全局视角下粒子几乎爬不动）。
const FADE = 0.965;          // 每帧保留率 → 拖尾长度（越大越长）
const MAX_PX_PER_SEC = 300;  // 满速粒子的屏幕流速（px/s），低速经 sqrt 压缩后仍可见
const LINE_WIDTH = 1.0;

const SPEED_STOPS = [
  [0.0, [56, 132, 255]],
  [0.2, [45, 180, 210]],
  [0.45, [80, 220, 140]],
  [0.7, [250, 200, 60]],
  [1.0, [245, 90, 66]],
];

function lerpColor(t) {
  const stops = SPEED_STOPS;
  if (t <= stops[0][0]) return stops[0][1];
  for (let i = 0; i < stops.length - 1; i += 1) {
    const [t0, c0] = stops[i];
    const [t1, c1] = stops[i + 1];
    if (t <= t1) {
      const k = (t - t0) / (t1 - t0);
      return [
        c0[0] + (c1[0] - c0[0]) * k,
        c0[1] + (c1[1] - c0[1]) * k,
        c0[2] + (c1[2] - c0[2]) * k,
      ];
    }
  }
  return stops[stops.length - 1][1];
}

export function createParticleApi(viewer) {
  let canvas = null;
  let ctx = null;
  let rafId = null;
  let sampler = null;
  let bounds = null;
  let speedMax = 1;
  let particles = [];
  let lastTime = 0;
  let requestId = 0;

  const scratchCart = new Cesium.Cartesian3();
  const scratchToPoint = new Cesium.Cartesian3();
  const scratchWin = new Cesium.Cartesian2();
  const scratchWinC = new Cesium.Cartesian2();
  const scratchWinE = new Cesium.Cartesian2();
  const scratchWinN = new Cesium.Cartesian2();
  const scratchCartoC = new Cesium.Cartographic();
  const scratchCartoE = new Cesium.Cartographic();
  const scratchCartoN = new Cesium.Cartographic();
  const lastCamPos = new Cesium.Cartesian3();
  const lastCamDir = new Cesium.Cartesian3();
  let camInit = false;

  function ensureCanvas() {
    if (canvas) return;
    canvas = document.createElement('canvas');
    canvas.style.position = 'absolute';
    canvas.style.top = '0';
    canvas.style.left = '0';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = '5';
    const container = viewer.container;
    if (getComputedStyle(container).position === 'static') {
      container.style.position = 'relative';
    }
    container.appendChild(canvas);
    ctx = canvas.getContext('2d');
  }

  function resize() {
    if (!canvas) return;
    const cssW = viewer.canvas.clientWidth;
    const cssH = viewer.canvas.clientHeight;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.floor(cssW * dpr);
    canvas.height = Math.floor(cssH * dpr);
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function makeSampler(data) {
    const { lons, lats, u, v, mask, nx, ny } = data;
    const lonMin = lons[0];
    const latMin = lats[0];
    const dLon = lons[1] - lons[0];
    const dLat = lats[1] - lats[0];
    const lonMax = lons[nx - 1];
    const latMax = lats[ny - 1];
    return (lon, lat) => {
      if (lon < lonMin || lon > lonMax || lat < latMin || lat > latMax) return null;
      let i = Math.floor((lon - lonMin) / dLon);
      let j = Math.floor((lat - latMin) / dLat);
      if (i < 0) i = 0;
      else if (i > nx - 2) i = nx - 2;
      if (j < 0) j = 0;
      else if (j > ny - 2) j = ny - 2;
      const tx = (lon - lons[i]) / dLon;
      const ty = (lat - lats[j]) / dLat;
      const i00 = j * nx + i;
      const i10 = i00 + 1;
      const i01 = i00 + nx;
      const i11 = i01 + 1;
      if (!mask[i00] || !mask[i10] || !mask[i01] || !mask[i11]) return null;
      const uu =
        (u[i00] * (1 - tx) + u[i10] * tx) * (1 - ty) +
        (u[i01] * (1 - tx) + u[i11] * tx) * ty;
      const vv =
        (v[i00] * (1 - tx) + v[i10] * tx) * (1 - ty) +
        (v[i01] * (1 - tx) + v[i11] * tx) * ty;
      return [uu, vv];
    };
  }

  function spawn() {
    for (let tries = 0; tries < 24; tries += 1) {
      const lon =
        bounds.lon_min + Math.random() * (bounds.lon_max - bounds.lon_min);
      const lat =
        bounds.lat_min + Math.random() * (bounds.lat_max - bounds.lat_min);
      if (sampler(lon, lat)) {
        const maxAge = 180 + Math.random() * 360;
        return {
          lon,
          lat,
          prevX: null,
          prevY: null,
          speed: 0,
          age: Math.random() * maxAge,
          maxAge,
        };
      }
    }
    return null;
  }

  // 粒子沿流场平流久了会卷进急流/涡心，导致大部分海区变空；
  // 给每个粒子有限寿命，到期随机重生到别处，维持全场均匀密度。
  function respawn(p) {
    const np = spawn();
    if (!np) return false;
    p.lon = np.lon;
    p.lat = np.lat;
    p.prevX = null;
    p.prevY = null;
    p.speed = 0;
    p.age = np.age;
    p.maxAge = np.maxAge;
    return true;
  }

  function project(lon, lat) {
    Cesium.Cartesian3.fromDegrees(lon, lat, 0, undefined, scratchCart);
    Cesium.Cartesian3.subtract(scratchCart, viewer.camera.position, scratchToPoint);
    if (Cesium.Cartesian3.dot(scratchToPoint, viewer.camera.direction) <= 0) {
      return null;
    }
    return Cesium.SceneTransforms.worldToWindowCoordinates(
      viewer.scene,
      scratchCart,
      scratchWin
    );
  }

  // 估算视野中心处经/纬度方向 1 像素各对应多少度，用于把 m/s 换算成屏幕 px/s。
  // 用屏幕中心点向东西/南北各偏移固定像素后 pickEllipsoid 反投影，比「相机正下方点
  // +0.1°」在远距离/倾斜视角下更稳（后者东西方向可能投影不足 0.5px 而退回 1e-5，
  // 导致东西向位移被压成 0，粒子只剩南北流动）。
  function computeDegPerPixel() {
    const cssW = viewer.canvas.clientWidth;
    const cssH = viewer.canvas.clientHeight;
    const cx = cssW / 2;
    const cy = cssH / 2;
    const ellipsoid = viewer.scene.globe.ellipsoid;
    scratchWinC.x = cx;
    scratchWinC.y = cy;
    scratchWinE.x = cx + 100;
    scratchWinE.y = cy;
    scratchWinN.x = cx;
    scratchWinN.y = cy - 100;
    const pC = viewer.camera.pickEllipsoid(scratchWinC, ellipsoid);
    const pE = viewer.camera.pickEllipsoid(scratchWinE, ellipsoid);
    const pN = viewer.camera.pickEllipsoid(scratchWinN, ellipsoid);
    if (!pC || !pE || !pN) return { x: 1e-5, y: 1e-5 };
    const gC = Cesium.Cartographic.fromCartesian(pC, undefined, scratchCartoC);
    const gE = Cesium.Cartographic.fromCartesian(pE, undefined, scratchCartoE);
    const gN = Cesium.Cartographic.fromCartesian(pN, undefined, scratchCartoN);
    const dppX = Math.abs(Cesium.Math.toDegrees(gE.longitude - gC.longitude)) / 100;
    const dppY = Math.abs(Cesium.Math.toDegrees(gN.latitude - gC.latitude)) / 100;
    return {
      x: Math.max(dppX, 1e-5),
      y: Math.max(dppY, 1e-5),
    };
  }

  // 相机移动/旋转时清空累积画布，避免旧拖尾在屏幕上残留成横跨的鬼影
  function cameraChanged() {
    const moved =
      Cesium.Cartesian3.distance(viewer.camera.positionWC, lastCamPos) > 100;
    const turned =
      Cesium.Cartesian3.distance(viewer.camera.directionWC, lastCamDir) > 0.002;
    Cesium.Cartesian3.clone(viewer.camera.positionWC, lastCamPos);
    Cesium.Cartesian3.clone(viewer.camera.directionWC, lastCamDir);
    if (!camInit) {
      camInit = true;
      return true;
    }
    return moved || turned;
  }

  function step(dt, dpp) {
    for (const p of particles) {
      p.age += 1;
      if (p.age > p.maxAge) {
        respawn(p);
        continue;
      }
      const w = sampler(p.lon, p.lat);
      if (!w) {
        respawn(p);
        continue;
      }
      const speed = Math.hypot(w[0], w[1]);
      p.speed = speed;
      if (speed < 1e-6) continue;
      // sqrt 压缩动态范围，让低速粒子也有可见的屏幕流动，同时保留相对强弱
      const pxPerSec = Math.sqrt(speed / speedMax) * MAX_PX_PER_SEC;
      p.lon += (w[0] / speed) * pxPerSec * dpp.x * dt;
      p.lat += (w[1] / speed) * pxPerSec * dpp.y * dt;
    }
  }

  function draw() {
    if (!ctx) return;
    const cssW = viewer.canvas.clientWidth;
    const cssH = viewer.canvas.clientHeight;

    if (cameraChanged()) {
      ctx.clearRect(0, 0, cssW, cssH);
      for (const p of particles) {
        p.prevX = null;
        p.prevY = null;
      }
    }

    // 累积淡出：已有像素 alpha 逐帧衰减，留下长拖尾
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = `rgba(0,0,0,${FADE})`;
    ctx.fillRect(0, 0, cssW, cssH);
    ctx.globalCompositeOperation = 'source-over';

    ctx.lineWidth = LINE_WIDTH;
    for (const p of particles) {
      const win = project(p.lon, p.lat);
      if (!win) {
        p.prevX = null;
        p.prevY = null;
        continue;
      }
      if (p.prevX !== null && p.prevX !== undefined) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.beginPath();
        ctx.moveTo(p.prevX, p.prevY);
        ctx.lineTo(win.x, win.y);
        ctx.stroke();
      }
      p.prevX = win.x;
      p.prevY = win.y;
    }
  }

  function tick(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    const dpp = computeDegPerPixel();
    step(dt, dpp);
    draw();
    rafId = requestAnimationFrame(tick);
  }

  function startLoop() {
    if (rafId) return;
    lastTime = performance.now();
    rafId = requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  const clearVectorField = () => {
    requestId += 1;
    stopLoop();
    sampler = null;
    particles = [];
    if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
    canvas = null;
    ctx = null;
  };

  const loadVectorField = async ({
    variable = 'current',
    timeIndex = 0,
    region = 'global',
  } = {}) => {
    if (!viewer) return null;
    const myId = ++requestId;
    const url = `/api/vector?variable=${variable}&time_index=${timeIndex}&region=${region}`;
    try {
      const resp = await fetch(url);
      const data = await resp.json();
      if (myId !== requestId) return null;

      ensureCanvas();
      resize();
      sampler = makeSampler(data);
      bounds = data.bounds;
      speedMax = data.speed_max || 1;

      const area =
        (bounds.lon_max - bounds.lon_min) * (bounds.lat_max - bounds.lat_min);
      const count = Math.max(500, Math.min(6000, Math.round(area / 0.4)));
      particles = [];
      for (let i = 0; i < count; i += 1) {
        const p = spawn();
        if (p) particles.push(p);
      }
      startLoop();
      return data;
    } catch (err) {
      console.warn('[Particle] load failed:', err);
      return null;
    }
  };

  return { loadVectorField, clearVectorField };
}
