export default function DepthSlider({
  depthIndex,
  setDepthIndex,
  depths = [],
}) {
  const max = Math.max(depths.length - 1, 0);
  const current = depths[depthIndex];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: '#C3C2BE' }}>深度</span>
        <span style={{ fontSize: 12, color: '#DAD9D7', fontWeight: 600 }}>
          {current != null ? `${current} m` : '--'}
        </span>
      </div>

      <input
        type="range"
        min={0}
        max={max}
        value={depthIndex}
        onChange={(e) => setDepthIndex(Number(e.target.value))}
        style={{ width: '100%', accentColor: '#DAD9D7', cursor: 'pointer' }}
      />
    </div>
  );
}
