// Route planning: shortest open path through the selected museums,
// optionally starting from the user's current position.

const EARTH_KM = 6371;
const rad = (d) => (d * Math.PI) / 180;

export function distanceKm(a, b) {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.sqrt(h));
}

function pathCost(order, dist, start) {
  let cost = start != null && order.length ? dist[start][order[0]] : 0;
  for (let i = 1; i < order.length; i++) cost += dist[order[i - 1]][order[i]];
  return cost;
}

// Exact search (branch & bound) — fine up to ~9 stops.
function exact(nodes, dist, start) {
  let best = null;
  let bestCost = Infinity;
  const used = new Array(dist.length).fill(false);
  const path = [];
  const walk = (cost) => {
    if (cost >= bestCost) return;
    if (path.length === nodes.length) {
      best = [...path];
      bestCost = cost;
      return;
    }
    for (const n of nodes) {
      if (used[n]) continue;
      const prev = path.length ? path[path.length - 1] : start;
      used[n] = true;
      path.push(n);
      walk(cost + (prev != null ? dist[prev][n] : 0));
      path.pop();
      used[n] = false;
    }
  };
  walk(0);
  return best;
}

// Heuristic: nearest neighbour + 2-opt, trying every first stop when there is no fixed start.
function heuristic(nodes, dist, start) {
  const firsts = start != null ? [null] : nodes;
  let best = null;
  let bestCost = Infinity;
  for (const first of firsts) {
    const left = new Set(nodes);
    const order = [];
    let cur = start;
    if (first != null) {
      order.push(first);
      left.delete(first);
      cur = first;
    }
    while (left.size) {
      let next = null;
      for (const n of left) if (next == null || dist[cur][n] < dist[cur][next]) next = n;
      order.push(next);
      left.delete(next);
      cur = next;
    }
    let improved = true;
    while (improved) {
      improved = false;
      for (let i = 0; i < order.length - 1; i++) {
        for (let k = i + 1; k < order.length; k++) {
          const candidate = [...order.slice(0, i), ...order.slice(i, k + 1).reverse(), ...order.slice(k + 1)];
          if (pathCost(candidate, dist, start) + 1e-9 < pathCost(order, dist, start)) {
            order.splice(0, order.length, ...candidate);
            improved = true;
          }
        }
      }
    }
    const cost = pathCost(order, dist, start);
    if (cost < bestCost) {
      bestCost = cost;
      best = order;
    }
  }
  return best;
}

/**
 * @param {Array<{lat:number,lng:number}>} stops
 * @param {{lat:number,lng:number}|null} origin
 * @returns {{ order: any[], totalKm: number }}
 */
export function planRoute(stops, origin) {
  const points = origin ? [...stops, origin] : stops;
  const dist = points.map((a) => points.map((b) => distanceKm(a, b)));
  const start = origin ? stops.length : null;
  const nodes = stops.map((_, i) => i);
  const idx = nodes.length <= 9 ? exact(nodes, dist, start) : heuristic(nodes, dist, start);
  return { order: idx.map((i) => stops[i]), totalKm: pathCost(idx, dist, start) };
}

// ---- Google Maps links -------------------------------------------------------

export function placeQuery(m) {
  const city = /Oświęcim/.test(m.address) ? '' : ', Kraków';
  return `${m.polishName}, ${m.address}${city}`;
}

export function googlePhotosUrl(m) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(placeQuery(m))}`;
}

export function navigateUrl(m) {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(placeQuery(m))}`;
}

// Google Maps links support only 3 waypoints on mobile, so long routes are split into legs.
const MAX_WAYPOINTS = 3;

export function routeLegs(ordered, origin, travelmode) {
  const legs = [];
  let from = origin ? `${origin.lat},${origin.lng}` : null;
  let rest = [...ordered];
  let fromIndex = 0;
  if (!from && rest.length) {
    from = placeQuery(rest[0]);
    rest = rest.slice(1);
    fromIndex = 1;
  }
  let stopNo = fromIndex;
  while (rest.length) {
    const chunk = rest.slice(0, MAX_WAYPOINTS + 1);
    rest = rest.slice(chunk.length);
    const dest = chunk[chunk.length - 1];
    const params = new URLSearchParams({ api: '1', origin: from, destination: placeQuery(dest), travelmode });
    const waypoints = chunk.slice(0, -1).map(placeQuery).join('|');
    if (waypoints) params.set('waypoints', waypoints);
    legs.push({
      url: `https://www.google.com/maps/dir/?${params.toString()}`,
      firstStop: legs.length === 0 && !origin ? 1 : stopNo + 1,
      lastStop: stopNo + chunk.length,
    });
    stopNo += chunk.length;
    from = placeQuery(dest);
  }
  return legs;
}
