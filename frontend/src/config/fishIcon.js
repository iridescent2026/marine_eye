// 鱼形 SVG 图标（转 data URI，供 Cesium billboard 使用）
// 科技感 + 真实感：流线型鱼身 + 分叉尾鳍 + 背鳍/腹鳍 + 发光眼睛 + 鳞片数据线 + 外圈雷达光环
function shade(hex, amt) {
  // amt: -1..1，负数变暗，正数变亮
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 0xff;
  let g = (n >> 8) & 0xff;
  let b = n & 0xff;
  if (amt >= 0) {
    r = Math.round(r + (255 - r) * amt);
    g = Math.round(g + (255 - g) * amt);
    b = Math.round(b + (255 - b) * amt);
  } else {
    r = Math.round(r * (1 + amt));
    g = Math.round(g * (1 + amt));
    b = Math.round(b * (1 + amt));
  }
  return `rgb(${r},${g},${b})`;
}

export function fishSvg(color = '#38bdf8') {
  const light = shade(color, 0.4);
  const dark = shade(color, -0.42);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32">
  <defs>
    <linearGradient id="body" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${light}"/>
      <stop offset="1" stop-color="${dark}"/>
    </linearGradient>
  </defs>

  <!-- 外圈科技光环 -->
  <circle cx="16" cy="16" r="15" fill="none" stroke="${color}" stroke-opacity="0.22" stroke-width="1"/>
  <circle cx="16" cy="16" r="15" fill="none" stroke="${color}" stroke-opacity="0.5" stroke-width="0.9" stroke-dasharray="2 3" stroke-linecap="round"/>

  <!-- 尾鳍（分叉） -->
  <path d="M25.5 13.5 C28 11 30 9.5 31.5 9 L29 16 L31.5 23 C30 22.5 28 21 25.5 18.5 Z" fill="${color}" opacity="0.85" stroke="#0b1220" stroke-width="0.8" stroke-linejoin="round"/>

  <!-- 背鳍 -->
  <path d="M14 9 C16 5.5 20 5.5 22 8.5 Z" fill="${dark}" opacity="0.9" stroke="#0b1220" stroke-width="0.7" stroke-linejoin="round"/>

  <!-- 腹鳍 -->
  <path d="M15 22 C16 25 19 25.5 21 23.5 Z" fill="${dark}" opacity="0.9" stroke="#0b1220" stroke-width="0.7" stroke-linejoin="round"/>

  <!-- 身体主体 -->
  <path d="M5 16 C6.5 11 12 8 17 8.5 C21.5 9 24.5 12 26 15 L26.5 16 C24.5 18 21.5 21 17 22.5 C12 23.5 6.5 21 5 16 Z" fill="url(#body)" stroke="#0b1220" stroke-width="0.9" stroke-linejoin="round"/>

  <!-- 身体高光 -->
  <path d="M7 14.5 C10 10.5 14 9.5 18 10" fill="none" stroke="#ffffff" stroke-opacity="0.35" stroke-width="1.2" stroke-linecap="round"/>

  <!-- 鳃线 -->
  <path d="M12.5 10.5 C14.5 13 14.5 19 12.5 21.5" fill="none" stroke="${dark}" stroke-width="1.1" stroke-linecap="round" opacity="0.9"/>

  <!-- 鳞片数据线 -->
  <path d="M10.5 13.5 C13 12 16 12 18.5 13.5" fill="none" stroke="${dark}" stroke-width="0.7" stroke-opacity="0.5"/>
  <path d="M10 16 C13 14.5 16.5 14.5 19.5 16" fill="none" stroke="${dark}" stroke-width="0.7" stroke-opacity="0.5"/>
  <path d="M10.5 18.5 C13 19.5 16 19.5 18.5 18.5" fill="none" stroke="${dark}" stroke-width="0.7" stroke-opacity="0.5"/>

  <!-- 发光眼睛 -->
  <circle cx="9" cy="13.2" r="3.1" fill="${color}" opacity="0.35"/>
  <circle cx="9" cy="13.2" r="1.7" fill="#eaf6ff"/>
  <circle cx="8.7" cy="12.9" r="0.8" fill="#0a1420"/>
  <circle cx="8.4" cy="12.6" r="0.3" fill="#ffffff"/>
</svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

// 导航图钉（水滴形定位 pin），底部尖端指向渔场位置
export function pinSvg(color = '#a855f7') {
  const light = shade(color, 0.4);
  const dark = shade(color, -0.42);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 48" width="40" height="48">
  <defs>
    <linearGradient id="pinBody" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${light}"/>
      <stop offset="1" stop-color="${dark}"/>
    </linearGradient>
  </defs>

  <!-- 光晕 -->
  <circle cx="20" cy="18" r="17" fill="none" stroke="${color}" stroke-opacity="0.25" stroke-width="1.2"/>

  <!-- 水滴主体 -->
  <path d="M20 1.5 C9.5 1.5 2 9.3 2 19.5 C2 27 8 34 20 46.5 C32 34 38 27 38 19.5 C38 9.3 30.5 1.5 20 1.5 Z" fill="url(#pinBody)" stroke="#0b1220" stroke-width="1.6" stroke-linejoin="round"/>

  <!-- 中心圆孔 -->
  <circle cx="20" cy="19.5" r="8" fill="#0b1220" opacity="0.9"/>
  <circle cx="20" cy="19.5" r="5.5" fill="${light}"/>
  <circle cx="20" cy="19.5" r="2.4" fill="#eaf6ff"/>
</svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
