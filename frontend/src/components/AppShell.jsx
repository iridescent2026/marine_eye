import { useCallback, useMemo, useState } from 'react';
import {
  ApiOutlined,
  CloudSyncOutlined,
  ExperimentOutlined,
} from '@ant-design/icons';

import CesiumAPIProvider from '../api/CesiumAPIProvider';
import { moduleConfig } from '../config/module';
import { FloatingWindowLayer } from './FloatingWindowLayer';
import CesiumViewer from './CesiumViewer';
import ModuleLauncher from './ModuleLauncher';
import { useWindowManager } from '../hooks/useWindowManager';
import WeatherPanelProvider from './WeatherPanelProvider';
import GlobalFisheryLayer from './GlobalFisheryLayer';
import WeatherPanel from './WeatherPanel';
import SceneModeToggle from './SceneModeToggle';

function AppShell() {
  const [viewer, setViewer] = useState(null);

  const { windows, open, hidden, close, update, focus, maximize, snapLeft, snapRight, registerCleanup } = useWindowManager();

  const handleViewerReady = useCallback((v) => {
    setViewer(v);
  }, []);

  const handleViewerDestroy = useCallback(() => {
    setViewer(null);
  }, []);

  const openModule = useMemo(() => {
    return (module) => {
      open({
        id: module.id,
        Component: module.component,
        props: {
          ...(module.props || {}),
          hidden: () => hidden(module.id),
          registerCleanup: (fn) => registerCleanup(module.id, fn),
        },
        policy: module.policy || {},
      });
    };
  }, [hidden, open, registerCleanup]);

  return (
    <div className="dovis-shell">
      <div className="cesium-stage">
        <CesiumViewer
          onReady={handleViewerReady}
          onDestroy={handleViewerDestroy}
        />
      </div>

      <header className="topbar">
        <div className="brand-lockup">
          <span className="brand-mark">ME</span>
          <div>
            <h1>Marine Eye</h1>
            <p>智海渔图 · 海洋环境预报</p>
          </div>
        </div>

        <ModuleLauncher
          modules={moduleConfig}
          onOpen={openModule}
        />

        <div className="topbar-right">
          {/* 从主页面「进入可视化系统」过来的入口：回到智海渔图工作台（桌面版与线上静态站同源都有 /m/） */}
          {!import.meta.env.DEV && (
            <a className="connection-pill workbench-back" href="/m/index.html">
              ← 返回工作台
            </a>
          )}
          <SceneModeToggle viewer={viewer} />
          <div className="connection-pill">
            <CloudSyncOutlined />
            <span>{viewer ? 'Cesium online' : 'Initializing'}</span>
          </div>
        </div>
      </header>

      {!viewer && (
        <div className="loading-slate">
          <ExperimentOutlined />
          <span>Loading ocean scene</span>
        </div>
      )}

      {viewer && (
        <CesiumAPIProvider viewer={viewer}>
          <WeatherPanelProvider>
            <GlobalFisheryLayer />
            <FloatingWindowLayer
              windows={windows}
              onMinimize={hidden}
              onClose={close}
              onUpdate={update}
              onFocus={focus}
              onMaximize={maximize}
              onSnapLeft={snapLeft}
              onSnapRight={snapRight}
            />
            <WeatherPanel />
          </WeatherPanelProvider>
        </CesiumAPIProvider>
      )}

      <div className="api-badge">
        <ApiOutlined />
        <span>API 5002</span>
      </div>
    </div>
  );
}

export default AppShell;
