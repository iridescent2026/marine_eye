import { useEffect, useState } from 'react';
import useCesiumAPI from '../hooks/useCesiumAPI';
import { useRegions } from '../hooks/useRegions';
import { useFisheryProfile } from '../hooks/useFisheryProfile';
import { REGION_GROUPS } from '../config/regions';
import { FISHERIES } from '../config/fisheries';
import FisheryProfilePanel from '../components/FisheryProfilePanel';

const panelStyle = {
  width: '100%',
  height: '100%',
  padding: '16px',
  background: 'rgba(38, 37, 35, 0.95)',
  color: '#F0F0F0',
  display: 'flex',
  flexDirection: 'column',
  gap: '10px',
  boxSizing: 'border-box',
  overflowY: 'auto',
  fontFamily: "'Inter', 'Segoe UI', sans-serif",
};

const titleStyle = {
  margin: 0,
  fontSize: '1.2rem',
  fontWeight: 700,
  letterSpacing: '0.5px',
  color: '#F0F0F0',
  fontFamily: "'Playfair Display', serif",
};

const groupTitleStyle = {
  margin: '10px 0 6px',
  fontSize: '0.78rem',
  fontWeight: 600,
  color: '#C3C2BE',
  textTransform: 'uppercase',
  letterSpacing: '0.08em',
};

const cardStyle = (active) => ({
  padding: '10px 12px',
  borderRadius: 8,
  border: '1px solid rgba(218,217,215,0.12)',
  background: active ? 'rgba(218,217,215,0.14)' : 'rgba(49, 48, 46, 0.6)',
  cursor: 'pointer',
  transition: 'border-color 0.2s',
  marginBottom: 6,
});

const fisheryStyle = {
  padding: '8px 10px 8px 24px',
  margin: '0 0 6px 10px',
  borderRadius: 6,
  border: '1px solid rgba(218,217,215,0.1)',
  background: 'rgba(31,30,28,0.6)',
  cursor: 'pointer',
  transition: 'background 0.2s',
};

export default function RegionModule({ registerCleanup }) {
  const api = useCesiumAPI();
  const { regions, active, highlight, clear } = useRegions();
  const profile = useFisheryProfile();
  const [expanded, setExpanded] = useState(null);

  useEffect(() => {
    registerCleanup?.(() => {
      clear();
      profile.close();
    });
  }, [registerCleanup, clear, profile.close]);

  const handleRegionClick = (r) => {
    if (active === r.id) {
      clear();
      setExpanded(null);
    } else {
      highlight(r.id);
      setExpanded(r.id);
    }
  };

  const handleFisheryClick = (f) => {
    api?.flyTo?.({ lon: f.lon, lat: f.lat, height: 100000 });
    api?.setFisherySelection?.({ fishery: f });
    profile.open(f);
  };

  const groups = REGION_GROUPS.map((g) => ({
    name: g,
    regions: regions.filter((r) => r.group === g),
  }));

  return (
    <div style={panelStyle}>
      <h2 style={titleStyle}>重点区域标注</h2>

      {groups.map((group) => (
        <div key={group.name}>
          <div style={groupTitleStyle}>{group.name}</div>
          {group.regions.map((r) => (
            <div key={r.id}>
              <div
                data-region-id={r.id}
                style={cardStyle(active === r.id)}
                onClick={() => handleRegionClick(r)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span
                    style={{
                      width: 10, height: 10, borderRadius: '50%',
                      background: r.color, display: 'inline-block',
                    }}
                  />
                  <span style={{ fontWeight: 600, color: '#F0F0F0', fontSize: 13 }}>{r.name}</span>
                  <span style={{ fontSize: 10, color: '#C3C2BE', marginLeft: 'auto' }}>{r.kind}</span>
                </div>
                <div style={{ fontSize: 11, color: 'rgba(195,194,190,0.7)', lineHeight: 1.5 }}>
                  {r.note}
                </div>
              </div>

              {expanded === r.id && (
                <div style={{ marginBottom: 8 }}>
                  {r.fisheries.map((fid) => {
                    const f = FISHERIES.find((x) => x.id === fid);
                    if (!f) return null;
                    return (
                      <div key={f.id} style={fisheryStyle} onClick={() => handleFisheryClick(f)}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span
                            style={{
                              width: 8, height: 8, borderRadius: '50%',
                              background: f.color, display: 'inline-block',
                            }}
                          />
                          <span style={{ fontWeight: 600, color: '#F0F0F0', fontSize: 12 }}>{f.name}</span>
                        </div>
                        <div style={{ fontSize: 13, fontWeight: 600, color: '#7dd3fc', marginTop: 3 }}>
                          {f.species}
                        </div>
                        <div style={{ fontSize: 10, color: 'rgba(195,194,190,0.6)', marginTop: 2 }}>
                          {f.type}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      ))}

      <div style={{ fontSize: 11, color: 'rgba(195,194,190,0.5)' }}>
        点击区域高亮边界，展开后点击渔场查看剖面
      </div>

      <FisheryProfilePanel
        fishery={profile.fishery}
        variable={profile.variable}
        setVariable={profile.setVariable}
        vertical={profile.vertical}
        timeseries={profile.timeseries}
        golden={profile.golden}
        loading={profile.loading}
        error={profile.error}
        onClose={() => {
          profile.close();
          api?.clearFisherySelection?.();
        }}
      />
    </div>
  );
}
