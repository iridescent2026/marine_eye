import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import cesium from 'vite-plugin-cesium';

// vite-plugin-cesium 在 base 不是 '/' 时会把 Cesium 资源拷到 <outDir>/<base>/cesium（多套了一层目录），
// 而页面引用的是 /<base>/cesium/...；这里在它拷完之后把目录挪回 <outDir>/cesium，让两边对齐。
function fixCesiumCopy() {
  let outDir = '';
  let base = '/';
  return {
    name: 'fix-cesium-copy',
    apply: 'build',
    configResolved(config) {
      outDir = path.isAbsolute(config.build.outDir)
        ? config.build.outDir
        : path.resolve(config.root, config.build.outDir);
      base = config.base || '/';
    },
    closeBundle: {
      // 必须排在 vite-plugin-cesium 的 closeBundle（拷贝资源）之后，否则会抢在拷贝完成前搬运
      order: 'post',
      sequential: true,
      async handler() {
        if (!outDir || base === '/' || base === './') return;
        const prefix = base.replace(/^\/+|\/+$/g, '');
        if (!prefix) return;
        const wrong = path.join(outDir, prefix, 'cesium');
        const right = path.join(outDir, 'cesium');
        if (!fs.existsSync(wrong)) return;
        if (fs.existsSync(right)) {
          fs.rmSync(wrong, { recursive: true, force: true });
        } else {
          // Windows 上目录 rename 偶尔 EPERM，改为复制 + 删除，并带重试
          await fs.promises.cp(wrong, right, { recursive: true });
          fs.rmSync(wrong, { recursive: true, force: true, maxRetries: 8, retryDelay: 120 });
        }
        try {
          const parent = path.join(outDir, prefix);
          if ((await fs.promises.readdir(parent)).length === 0) await fs.promises.rmdir(parent);
        } catch {
          // 目录非空或已不存在都无所谓
        }
      },
    },
  };
}

// 构建产物挂在 /map/：桌面版与线上静态站的根路径让给工作台主页面（marine-app），
// 三维海图由主页面的「进入可视化系统」进入 /map/index.html。本地 dev 仍在根路径，走 Vite 代理连 5002。
export default defineConfig(({ command }) => ({
  base: process.env.VITE_BASE || (command === 'build' ? '/map/' : '/'),
  plugins: [react(), cesium(), fixCesiumCopy()],
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5002',
        changeOrigin: true
      },
      '/tiles': {
        target: 'http://127.0.0.1:5002',
        changeOrigin: true,
      },
      '/static': {
        target: 'http://127.0.0.1:5002',
        changeOrigin: true,
      }
    }
  }
}));
