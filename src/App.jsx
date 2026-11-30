import { useCallback, useEffect, useRef, useState } from 'react';
import museums from './data/museums.json';
import photos from './data/photos.json';
import MapView from './components/MapView.jsx';
import MuseumSheet from './components/MuseumSheet.jsx';
import RoutePanel from './components/RoutePanel.jsx';
import ListPanel from './components/ListPanel.jsx';
import StampOverlay from './components/StampOverlay.jsx';
import Legend from './components/Legend.jsx';
import { groupColor } from './lib/groups.js';
import { planRoute } from './lib/route.js';
import {
  loadAchievements, saveAchievements, requestPersistentStorage, exportAchievements, readBackupFile,
} from './lib/storage.js';

const byId = new Map(museums.map((m) => [m.id, m]));

function getPosition() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  });
}

export default function App() {
  const [achievements, setAchievements] = useState(loadAchievements);
  const [selectedId, setSelectedId] = useState(null);
  const [panel, setPanel] = useState(null); // null | 'museum' | 'route' | 'list'
  const [routeIds, setRouteIds] = useState([]);
  const [plan, setPlan] = useState(null);
  const [mode, setMode] = useState('walking');
  const [useMyLocation, setUseMyLocation] = useState(true);
  const [busy, setBusy] = useState(false);
  const [userPos, setUserPos] = useState(null);
  const [focus, setFocus] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [legendOpen, setLegendOpen] = useState(false);
  const [stamping, setStamping] = useState(null); // { id, date } while the stamp animation plays
  const [popId, setPopId] = useState(null);
  const fileInput = useRef(null);

  useEffect(() => saveAchievements(achievements), [achievements]);
  useEffect(() => requestPersistentStorage(), []);

  const done = Object.keys(achievements).filter((id) => byId.has(+id)).length;
  const selected = selectedId != null ? byId.get(selectedId) : null;

  const toggleRoute = useCallback((id) => {
    setPlan(null);
    setRouteIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  }, []);

  const onMarkerClick = useCallback(
    (id) => {
      if (panel === 'route' && !plan) return toggleRoute(id);
      setSelectedId(id);
      setPanel('museum');
    },
    [panel, plan, toggleRoute],
  );

  const achieve = (id) => {
    const date = new Date().toISOString();
    setAchievements((a) => ({ ...a, [id]: date }));
    setStamping({ id, date });
  };
  const finishStamping = useCallback(() => {
    setStamping((s) => {
      if (s) {
        setPopId(s.id);
        setTimeout(() => setPopId(null), 700);
      }
      return null;
    });
  }, []);
  const remove = (id) => {
    if (!window.confirm('Remove the stamp for this museum?')) return;
    setAchievements((a) => {
      const next = { ...a };
      delete next[id];
      return next;
    });
  };

  const buildRoute = async () => {
    let origin = null;
    if (useMyLocation) {
      setBusy(true);
      origin = await getPosition();
      setBusy(false);
      if (origin) setUserPos(origin);
      else window.alert('Could not get your location — the route will start at the first museum.');
    }
    const stops = routeIds.map((id) => byId.get(id));
    const result = { ...planRoute(stops, origin), origin };
    setPlan(result);
    const pts = [...(origin ? [origin] : []), ...result.order].map((p) => [p.lat, p.lng]);
    if (pts.length > 1) setFocus({ bounds: pts });
  };

  const locate = async () => {
    const pos = await getPosition();
    if (!pos) return window.alert('Location is unavailable. Allow location access in your browser settings.');
    setUserPos(pos);
    setFocus({ ...pos, zoom: 15 });
  };

  const importBackup = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const imported = await readBackupFile(file);
      setAchievements((a) => ({ ...a, ...imported }));
      window.alert(`Imported ${Object.keys(imported).length} stamps.`);
    } catch {
      window.alert('That file is not a valid Museum Hero backup.');
    }
  };

  const routePath = plan
    ? [...(plan.origin ? [plan.origin] : []), ...plan.order].map((p) => [p.lat, p.lng])
    : null;

  return (
    <div className="app">
      <MapView
        museums={museums}
        achievements={achievements}
        selectedId={panel === 'museum' ? selectedId : null}
        routeIds={panel === 'route' || plan ? routeIds : []}
        routePath={routePath}
        userPos={userPos}
        focus={focus}
        popId={popId}
        onMarkerClick={onMarkerClick}
      />

      <header className="topbar">
        <button className="brand" onClick={() => setLegendOpen((o) => !o)} aria-expanded={legendOpen}>
          <strong>Museum Hero</strong>
          <span className="progress-label">{done} / {museums.length} stamps <span className={`caret ${legendOpen ? 'up' : ''}`}>▾</span></span>
          <div className="progress"><div style={{ width: `${(done / museums.length) * 100}%` }} /></div>
          {legendOpen && <Legend museums={museums} achievements={achievements} />}
        </button>
        <button className="icon-btn" onClick={() => setMenuOpen((o) => !o)} aria-label="Menu" aria-expanded={menuOpen}>⋯</button>
        {menuOpen && (
          <div className="menu" onClick={() => setMenuOpen(false)}>
            <button onClick={() => exportAchievements(achievements)}>Save backup file</button>
            <button onClick={() => fileInput.current?.click()}>Restore from backup</button>
            <p className="muted small">
              Stamps are stored only in this browser on this device. Use a backup to move them.
            </p>
          </div>
        )}
        <input ref={fileInput} type="file" accept="application/json,.json" hidden onChange={importBackup} />
      </header>

      <div className="fabs">
        <button className="fab" onClick={locate} aria-label="Show my location">◎</button>
        <button className={`fab ${panel === 'list' ? 'on' : ''}`} onClick={() => setPanel(panel === 'list' ? null : 'list')}>List</button>
        <button className={`fab ${panel === 'route' ? 'on' : ''}`} onClick={() => setPanel(panel === 'route' ? null : 'route')}>Route</button>
      </div>

      {panel === 'museum' && selected && (
        <MuseumSheet
          museum={selected}
          photos={photos[selected.id]?.photos}
          photoCategory={photos[selected.id]?.category}
          photoExclude={photos[selected.id]?.exclude}
          achievedAt={achievements[selected.id]}
          inRoute={routeIds.includes(selected.id)}
          justStamped={stamping?.id === selected.id}
          onAchieve={() => achieve(selected.id)}
          onRemove={() => remove(selected.id)}
          onToggleRoute={() => toggleRoute(selected.id)}
          onClose={() => setPanel(null)}
        />
      )}

      {panel === 'route' && (
        <RoutePanel
          museums={museums}
          routeIds={routeIds}
          plan={plan}
          mode={mode}
          busy={busy}
          useMyLocation={useMyLocation}
          onModeChange={setMode}
          onUseMyLocationChange={setUseMyLocation}
          onRemove={toggleRoute}
          onClear={() => { setPlan(null); setRouteIds([]); }}
          onAddUnvisited={() => { setPlan(null); setRouteIds(museums.filter((m) => !achievements[m.id]).map((m) => m.id)); }}
          onBuild={buildRoute}
          onClose={() => setPanel(null)}
          onFocus={(m) => setFocus({ lat: m.lat, lng: m.lng, zoom: 16 })}
        />
      )}

      {panel === 'list' && (
        <ListPanel
          museums={museums}
          achievements={achievements}
          onPick={(m) => { setSelectedId(m.id); setPanel('museum'); setFocus({ lat: m.lat, lng: m.lng, zoom: 16 }); }}
          onClose={() => setPanel(null)}
        />
      )}

      {stamping && (
        <StampOverlay
          museum={byId.get(stamping.id)}
          date={stamping.date}
          color={groupColor(byId.get(stamping.id).group)}
          onDone={finishStamping}
        />
      )}
    </div>
  );
}
