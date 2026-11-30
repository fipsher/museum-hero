import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  loadData, saveData, stampDates, setStamp, setNote, merge, hasAnyData,
  requestPersistentStorage, exportBackup, readBackupFile,
} from './lib/store.js';
import { readSyncLink, hasSyncInUrl, clearSyncFromUrl } from './lib/sync.js';
import { readProgressLink, hasFriendInUrl, compareStates } from './lib/compare.js';
import FriendsPanel from './components/FriendsPanel.jsx';
import ComparePanel from './components/ComparePanel.jsx';
import { useInstall, isIOS, isStandalone } from './lib/install.js';
import SyncPanel from './components/SyncPanel.jsx';
import ImportPreview from './components/ImportPreview.jsx';
import InstallSheet from './components/InstallSheet.jsx';
import { UpdateToast, InstallBanner, WelcomeCard } from './components/Toasts.jsx';

const WELCOME_DONE = 'museumHero.welcomeDone';
const welcomeDone = () => { try { return localStorage.getItem(WELCOME_DONE) === '1'; } catch { return true; } };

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
  const [data, setData] = useState(loadData);
  const achievements = useMemo(() => stampDates(data), [data]);
  const [selectedId, setSelectedId] = useState(null);
  const [panel, setPanel] = useState(null); // null | 'museum' | 'route' | 'list' | 'sync' | 'install'
  const [pendingImport, setPendingImport] = useState(null); // { result, summary, changed }
  const [friend, setFriend] = useState(null); // friend's progress while comparing — memory only, never saved
  const [compareView, setCompareView] = useState('lists');
  const install = useInstall();
  const [showWelcome, setShowWelcome] = useState(() => isStandalone() && isIOS() && !welcomeDone() && !hasAnyData(loadData()));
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

  const dataRef = useRef(data);
  useEffect(() => {
    dataRef.current = data;
    saveData(data);
  }, [data]);
  useEffect(() => requestPersistentStorage(), []);

  const startImport = useCallback(async (text) => {
    try {
      const incoming = await readSyncLink(text);
      setPendingImport(merge(dataRef.current, incoming));
    } catch {
      window.alert('That doesn’t look like a valid Museum Hero sync link.');
    }
  }, []);

  const startCompare = useCallback(async (text) => {
    try {
      setFriend(await readProgressLink(text));
      setCompareView('lists');
      setPanel('compare');
    } catch {
      window.alert('That doesn’t look like a valid Museum Hero progress link.');
    }
  }, []);

  // Opening a sync link (#sync=…) previews a merge; a friend link (#friend=…) opens the comparison.
  useEffect(() => {
    const check = () => {
      if (hasFriendInUrl()) {
        const hash = location.hash;
        clearSyncFromUrl();
        startCompare(hash);
        return;
      }
      if (!hasSyncInUrl()) return;
      const hash = location.hash;
      clearSyncFromUrl();
      startImport(hash);
    };
    check();
    window.addEventListener('hashchange', check);
    return () => window.removeEventListener('hashchange', check);
  }, [startImport, startCompare]);

  const confirmImport = () => {
    // Re-merge against the latest data in case it changed while the dialog was open.
    setData((cur) => merge(cur, pendingImport.result).result);
    setPendingImport(null);
    setShowWelcome(false);
    setPanel(null);
  };

  const dismissWelcome = () => {
    try { localStorage.setItem(WELCOME_DONE, '1'); } catch { /* ignore */ }
    setShowWelcome(false);
  };

  const openInstall = async () => {
    if (!(await install.prompt())) setPanel('install');
  };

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
    setData((d) => setStamp(d, id, date));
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
    setData((d) => setStamp(d, id, null));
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
      setPendingImport(merge(dataRef.current, await readBackupFile(file)));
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
        compareStates={friend && panel === 'compare' && compareView === 'map' ? compareStates(museums, achievements, friend) : null}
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
            <button onClick={() => setPanel('friends')}>Compare with a friend</button>
            <button onClick={() => setPanel('sync')}>Sync devices</button>
            {!install.installed && <button onClick={openInstall}>Install app</button>}
            <button onClick={() => exportBackup(data)}>Save backup file</button>
            <button onClick={() => fileInput.current?.click()}>Restore from backup</button>
            <p className="muted small">
              Stamps and notes are stored only on this device. Use Sync devices to copy them to another one.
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
          note={data.notes[selected.id]}
          onSaveNote={(n) => setData((d) => setNote(d, selected.id, n))}
          inRoute={routeIds.includes(selected.id)}
          justStamped={stamping?.id === selected.id}
          onAchieve={() => achieve(selected.id)}
          onRemove={() => remove(selected.id)}
          onToggleRoute={() => toggleRoute(selected.id)}
          friendInfo={friend && { name: friend.name, at: friend.stamps[selected.id], rating: friend.ratings[selected.id] }}
          onClose={() => setPanel(friend ? 'compare' : null)}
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

      {panel === 'friends' && (
        <FriendsPanel
          data={data}
          stampCount={Object.keys(achievements).length}
          onPaste={startCompare}
          onClose={() => setPanel(null)}
        />
      )}

      {panel === 'compare' && friend && (
        <ComparePanel
          museums={museums}
          achievements={achievements}
          myRatings={Object.fromEntries(Object.entries(data.notes).filter(([, n]) => n.rating).map(([id, n]) => [id, n.rating]))}
          friend={friend}
          view={compareView}
          onView={setCompareView}
          onPick={(m) => { setSelectedId(m.id); setPanel('museum'); setFocus({ lat: m.lat, lng: m.lng, zoom: 16 }); }}
          onCatchUp={(ids) => { setFriend(null); setPlan(null); setRouteIds(ids); setPanel('route'); }}
          onClose={() => { setFriend(null); setPanel(null); }}
        />
      )}

      {panel === 'sync' && (
        <SyncPanel
          data={data}
          onPaste={startImport}
          onSaveBackup={() => exportBackup(data)}
          onRestoreBackup={() => fileInput.current?.click()}
          onClose={() => setPanel(null)}
        />
      )}

      {panel === 'install' && (
        <InstallSheet ios={install.ios} onClose={() => setPanel(null)} onOpenSync={() => setPanel('sync')} />
      )}

      {pendingImport && (
        <ImportPreview
          summary={pendingImport.summary}
          changed={pendingImport.changed}
          showInstalledHint={isIOS() && !isStandalone()}
          onConfirm={confirmImport}
          onCancel={() => setPendingImport(null)}
        />
      )}

      <div className="toasts">
        <UpdateToast />
        {showWelcome && !panel && (
          <WelcomeCard onPaste={() => { dismissWelcome(); setPanel('sync'); }} onDismiss={dismissWelcome} />
        )}
        {install.showBanner && !panel && !showWelcome && (
          <InstallBanner ios={install.ios} onInstall={() => { install.dismiss(); openInstall(); }} onDismiss={install.dismiss} />
        )}
      </div>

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
