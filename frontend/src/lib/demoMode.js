// 静态演示模式（构建时设 VITE_STATIC_DEMO=1 才启用）：
// 没有后端，所有 /api/* 请求改读预生成好的 /demo-data 静态文件（由 scripts/build_static_demo.py 生成）。
// 预生成哪些帧、哪些等值面，统一由 scripts/static-demo-plan.json 约定，生成脚本和前端共用同一份。
import plan from '../../../scripts/static-demo-plan.json';

export const STATIC_DEMO = import.meta.env.VITE_STATIC_DEMO === '1';

const ROOT = '/demo-data';

const snap = (value, list) => {
  let best = list[0];
  for (const item of list) {
    if (Math.abs(item - value) < Math.abs(best - value)) best = item;
  }
  return best;
};

/** 栅格要读的静态文件名：只有温度有逐帧 + 多层，其余要素一张单帧 */
export function demoRasterFile(variable, timeIndex, depthIndex) {
  if (variable === 'temperature') {
    const t = snap(Number(timeIndex) || 0, plan.temperature_times);
    const d = snap(Number(depthIndex) || 0, plan.temperature_depths);
    return `temperature_t${t}_d${d}.png`;
  }
  return `${variable}_t${plan.single_time}_d0.png`;
}

/** 栅格图片地址：正常走后端；静态演示直接指向 demo-data 文件（Cesium 用 <img>/fetch 取，不经过下面的 fetch 包装） */
export function rasterUrl(variable, timeIndex, depthIndex, region) {
  if (!STATIC_DEMO) {
    return `/api/raster?variable=${variable}&time_index=${timeIndex}&depth_index=${depthIndex}&region=${region}`;
  }
  return `${ROOT}/raster/${demoRasterFile(variable, timeIndex, depthIndex)}`;
}

function nearestIso(variable, isoValue) {
  const list = plan.isosurfaces[variable] || plan.isosurfaces.temperature;
  return snap(Number(isoValue) || 0, list);
}

export function installDemoFetch() {
  if (!STATIC_DEMO || typeof window === 'undefined' || window.__demoFetchInstalled) return;
  window.__demoFetchInstalled = true;
  const realFetch = window.fetch.bind(window);
  const json = (obj) =>
    new Response(JSON.stringify(obj), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });

  window.fetch = async (input, init) => {
    const raw = typeof input === 'string' ? input : input && input.url;
    if (!raw || !raw.startsWith('/api/')) return realFetch(input, init);

    const url = new URL(raw, window.location.origin);
    const path = url.pathname;
    const q = url.searchParams;

    switch (path) {
      case '/api/config':
        return realFetch(`${ROOT}/config.json`);
      case '/api/times':
        return realFetch(`${ROOT}/times.json`);
      case '/api/raster':
        return realFetch(
          `${ROOT}/raster/${demoRasterFile(
            q.get('variable') || 'temperature',
            q.get('time_index'),
            q.get('depth_index')
          )}`
        );
      case '/api/vector': {
        const variable = q.get('variable') || 'current';
        const t = snap(Number(q.get('time_index')) || 0, plan.vector_times);
        return realFetch(`${ROOT}/vector_${variable}_t${t}.json`);
      }
      case '/api/volume': {
        const variable = q.get('variable') || 'temperature';
        let res = await realFetch(`${ROOT}/volume_${variable}.f32`);
        if (!res.ok) res = await realFetch(`${ROOT}/volume_${plan.volume_variable}.f32`);
        if (!res.ok) return res;
        const buffer = await res.arrayBuffer();
        return new Response(buffer, {
          status: 200,
          headers: { 'X-Shape': plan.volume_shape },
        });
      }
      case '/api/export_tileset': {
        const variable = q.get('variable') || 'temperature';
        const iso = nearestIso(variable, q.get('iso_value'));
        const base = `${ROOT}/tiles/${variable}_${iso}`;
        return json({
          cache_key: `demo-${variable}-${iso}`,
          tileset_url: `${base}/tileset.json`,
          b3dm_url: `${base}/iso.b3dm`,
          cached: true,
          paths: {},
        });
      }
      case '/api/profile/vertical':
        return realFetch(`${ROOT}/profile_vertical_${q.get('variable') || 'oxygen'}.json`);
      case '/api/profile/timeseries':
        return realFetch(`${ROOT}/profile_timeseries_${q.get('variable') || 'oxygen'}.json`);
      case '/api/profile/golden':
        return realFetch(`${ROOT}/profile_golden.json`);
      case '/api/fishery/profile':
        return realFetch(`${ROOT}/fishery_profile.json`);
      case '/api/weather/now':
        return realFetch(`${ROOT}/weather_now.json`);
      default:
        console.warn('[static-demo] 未预置的接口：', raw);
        return new Response(JSON.stringify({ detail: 'static demo: endpoint not mocked' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' },
        });
    }
  };
}
