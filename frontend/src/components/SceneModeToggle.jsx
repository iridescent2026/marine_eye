import { useEffect, useState } from 'react';
import * as Cesium from 'cesium';

const MODES = [
  { key: '2D', value: Cesium.SceneMode.SCENE2D },
  { key: '3D', value: Cesium.SceneMode.SCENE3D },
];

export default function SceneModeToggle({ viewer }) {
  const [mode, setMode] = useState(Cesium.SceneMode.SCENE3D);

  useEffect(() => {
    if (!viewer) return;
    const scene = viewer.scene;
    const sync = () => setMode(scene.mode);
    sync();
    scene.morphComplete.addEventListener(sync);
    return () => scene.morphComplete.removeEventListener(sync);
  }, [viewer]);

  const go = (value) => {
    if (!viewer) return;
    if (value === Cesium.SceneMode.SCENE2D) viewer.scene.morphTo2D(0.8);
    else viewer.scene.morphTo3D(0.8);
  };

  return (
    <div className="scene-mode-toggle" title="二维 / 三维切换">
      {MODES.map((m) => (
        <button
          key={m.key}
          className={mode === m.value ? 'active' : ''}
          onClick={() => go(m.value)}
        >
          {m.key}
        </button>
      ))}
    </div>
  );
}
