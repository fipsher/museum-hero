import { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, CircleMarker, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import { groupColor } from '../lib/groups.js';

const KRAKOW = [50.0614, 19.9366];
const iconCache = new Map();

function pinIcon(id, { achieved, selected, inRoute, mustSee, color, pop }) {
  const key = `${id}|${achieved}|${selected}|${inRoute}|${mustSee}|${pop}`;
  if (!iconCache.has(key)) {
    const cls = ['pin', achieved && 'achieved', selected && 'selected', inRoute && 'in-route', mustSee && 'must-see', pop && 'pop']
      .filter(Boolean)
      .join(' ');
    iconCache.set(
      key,
      L.divIcon({
        className: 'pin-wrap',
        html: `<div class="${cls}" style="--c:${color}">${id}</div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      }),
    );
  }
  return iconCache.get(key);
}

function FocusController({ focus }) {
  const map = useMap();
  useEffect(() => {
    if (!focus) return;
    if (focus.bounds) map.fitBounds(focus.bounds, { padding: [60, 60], maxZoom: 16 });
    else map.flyTo([focus.lat, focus.lng], Math.max(map.getZoom(), focus.zoom ?? 15), { duration: 0.6 });
  }, [focus, map]);
  return null;
}

export default function MapView({ museums, achievements, selectedId, routeIds, routePath, userPos, focus, popId, onMarkerClick }) {
  const routeSet = useMemo(() => new Set(routeIds), [routeIds]);
  return (
    <MapContainer center={KRAKOW} zoom={14} className="map" zoomControl={false}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        maxZoom={19}
        crossOrigin="anonymous"
      />
      {routePath?.length > 1 && (
        <Polyline positions={routePath} pathOptions={{ className: 'route-line', weight: 4, dashArray: '8 8' }} />
      )}
      {museums.map((m) => (
        <Marker
          key={m.id}
          position={[m.lat, m.lng]}
          icon={pinIcon(m.id, {
            achieved: !!achievements[m.id],
            selected: m.id === selectedId,
            inRoute: routeSet.has(m.id),
            mustSee: m.mustSee,
            color: groupColor(m.group),
            pop: m.id === popId,
          })}
          zIndexOffset={m.id === selectedId ? 1000 : 0}
          eventHandlers={{ click: () => onMarkerClick(m.id) }}
          title={m.name}
        />
      ))}
      {userPos && (
        <CircleMarker
          center={[userPos.lat, userPos.lng]}
          radius={8}
          pathOptions={{ className: 'user-dot', weight: 3, fillOpacity: 1 }}
        />
      )}
      <FocusController focus={focus} />
    </MapContainer>
  );
}
