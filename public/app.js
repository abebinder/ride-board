const $ = (s, root = document) => root.querySelector(s);
const APPS = { whatsapp: 'WhatsApp', signal: 'Signal', telegram: 'Telegram', sms: 'Text message' };
const HOME = [47.61, -122.33]; // Seattle, used until the phone shares a location

function el(tag, props = {}, ...children) {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...children);
  return n;
}

async function api(method, url, body, headers = {}) {
  let res;
  try {
    res = await fetch('/api' + url, {
      method, headers: { 'Content-Type': 'application/json', ...headers }, body: body && JSON.stringify(body),
    });
  } catch { throw new Error("Can't reach Ride Board. Check your connection and try again."); }
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}

// Codes for trips posted from this phone: { tripId: code }
const mine = {
  all() { try { return JSON.parse(localStorage.getItem('myTrips')) || {}; } catch { return {}; } },
  save(trips) { localStorage.setItem('myTrips', JSON.stringify(trips)); },
};

// ---------- Maps ----------
function makeMap(id) {
  const map = L.map(id).setView(HOME, 11);
  L.tileLayer(CONFIG.tileUrl, { maxZoom: 18, attribution: CONFIG.attribution }).addTo(map);
  return map;
}
const pin = (label, cls = '') => L.divIcon({
  className: '', html: el('div', { className: 'pin ' + cls, textContent: label }).outerHTML, iconSize: [30, 30], iconAnchor: [15, 15],
});
const maps = {};

// Phones only share location with https sites (or localhost), so hide the button elsewhere.
document.querySelectorAll('.locate').forEach((b) => {
  b.hidden = !window.isSecureContext || !navigator.geolocation;
  b.onclick = () => {
    b.disabled = true;
    b.textContent = 'Finding you';
    const done = (label) => { b.disabled = false; b.textContent = label; };
    navigator.geolocation.getCurrentPosition((p) => {
      maps[b.dataset.map].setView([p.coords.latitude, p.coords.longitude], 13);
      done('My location');
    }, () => done('Location unavailable'), { timeout: 10000 });
  };
});

// ---------- Trips ----------
let trips = [];
let markers;
let routeLine;
let selected = null;

const miles = (t) => L.latLng(t.start).distanceTo(t.end) / 1609.34;
const when = (t) => (t.leavesNow ? 'Now' : new Date(t.leavesAt).toLocaleString([], {
  weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
}));

async function loadTrips() {
  try {
    trips = await api('GET', '/trips');
  } catch (e) {
    $('#count').textContent = "Couldn't load trips";
    $('#list').replaceChildren(el('p', { className: 'empty', textContent: e.message }));
    return;
  }
  markers.clearLayers();
  for (const t of trips) {
    L.marker(t.start, { icon: pin('$' + t.offer, 'price'), title: t.startLabel + ' to ' + t.endLabel })
      .on('click', () => {
        select(t);
        document.getElementById('trip-' + t.id)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }).addTo(markers);
  }
  showNearby();
}

// "Nearby" is whatever part of the map the driver is looking at. Own trips always show.
function showNearby() {
  const own = mine.all();
  const bounds = maps.trips.getBounds();
  const shown = trips.filter((t) => own[t.id] || bounds.contains(t.start))
    .sort((a, b) => !!own[b.id] - !!own[a.id]);
  // Keep existing cards so an open contact panel survives moving the map.
  const cards = shown.map((t) => document.getElementById('trip-' + t.id) || card(t, !!own[t.id]));
  $('#count').textContent = shown.length === 1 ? '1 trip here' : `${shown.length} trips here`;
  $('#list').replaceChildren(...(cards.length ? cards
    : [el('p', { className: 'empty', textContent: 'No trips start in this area. Move the map or zoom out to see more.' })]));
}

function select(t) {
  selected = t.id;
  document.querySelectorAll('.trip').forEach((c) => c.classList.toggle('selected', c.id === 'trip-' + t.id));
  routeLine.clearLayers();
  L.polyline([t.start, t.end], { color: '#14211c', weight: 3, dashArray: '6 6' }).addTo(routeLine);
  L.marker(t.end, { icon: pin('B', 'end') }).addTo(routeLine);
}

function card(t, isMine) {
  const c = el('article', { className: 'trip' + (selected === t.id ? ' selected' : ''), id: 'trip-' + t.id },
    el('div', { className: 'top' },
      el('div', { className: 'route' }, t.startLabel, el('small', { textContent: 'to' }), t.endLabel),
      el('div', { className: 'price-tag', textContent: '$' + t.offer })),
    el('p', { className: 'meta', textContent: `${when(t)} · ${t.name} · about ${Math.max(1, Math.round(miles(t)))} mi straight line` }));
  const error = el('p', { className: 'error', hidden: true });
  error.setAttribute('role', 'alert');
  const run = (button, fn) => async () => {
    button.disabled = true;
    error.hidden = true;
    try { await fn(); } catch (e) { error.textContent = e.message; error.hidden = false; }
    button.disabled = false;
  };

  const map = el('button', { type: 'button', className: 'secondary', textContent: 'Show route' });
  map.onclick = () => { select(t); maps.trips.fitBounds([t.start, t.end], { padding: [45, 45] }); scrollTo({ top: 0, behavior: 'smooth' }); };
  const main = el('button', { type: 'button' });
  if (isMine) {
    main.className = 'secondary danger';
    main.textContent = 'Remove my trip';
    main.onclick = run(main, async () => {
      await api('DELETE', '/trips/' + t.id, null, { 'X-Edit-Code': mine.all()[t.id] });
      const rest = mine.all();
      delete rest[t.id];
      mine.save(rest);
      if (selected === t.id) { selected = null; routeLine.clearLayers(); }
      c.remove();
      await loadTrips();
    });
  } else {
    main.className = 'primary';
    main.textContent = `Contact ${t.name}`;
    main.onclick = run(main, async () => {
      const info = await api('GET', `/trips/${t.id}/contact`);
      main.remove();
      c.append(contactPanel(t, info));
    });
  }
  c.append(el('div', { className: 'actions' }, map, main), error);
  return c;
}

function contactPanel(t, { app, handle }) {
  const message = `Hi ${t.name}, I saw your trip on Ride Board: ${t.startLabel} to ${t.endLabel}, ` +
    `${t.leavesNow ? 'leaving now' : when(t)}, $${t.offer}. I can drive you. Does that still work?`;
  const m = encodeURIComponent(message);
  const link = {
    whatsapp: `https://wa.me/${handle.slice(1)}?text=${m}`,
    telegram: `https://t.me/${handle}?text=${m}`,
    signal: `https://signal.me/#p/${handle}`,
    sms: `sms:${handle}?&body=${m}`,
  }[app];
  const shown = app === 'telegram' ? '@' + handle : handle;
  const open = el('a', { className: 'primary', href: link, textContent: app === 'sms' ? 'Open text message' : `Open ${APPS[app]}` });
  if (app !== 'sms') { open.target = '_blank'; open.rel = 'noopener'; }
  return el('div', { className: 'contact' },
    el('p', {}, el('strong', { textContent: `${APPS[app]}: ${shown}` })),
    el('p', { textContent: message }),
    el('div', { className: 'actions' }, open, copyButton('Copy message', message), copyButton('Copy contact', shown)));
}

function copyButton(label, value) {
  const b = el('button', { type: 'button', className: 'secondary', textContent: label });
  b.onclick = async () => {
    let ok = true;
    try { await navigator.clipboard.writeText(value); } catch {
      // Plain http on a phone has no clipboard API, so use the older method.
      const box = el('textarea', { value, readOnly: true });
      box.style.cssText = 'position:fixed;top:0;opacity:0';
      document.body.append(box);
      box.select();
      ok = document.execCommand('copy');
      box.remove();
    }
    b.textContent = ok ? 'Copied' : "Couldn't copy";
    setTimeout(() => { b.textContent = label; }, 1800);
  };
  return b;
}

// ---------- Post ----------
const form = $('#form');
const points = {};
const unconfirmed = { start: false, end: false }; // pin moved, address not looked up yet
const version = { start: 0, end: 0 }; // goes up on every change, so a slow lookup can't overwrite newer input
let placing = 'start';

const addressInput = (which) => form[which + 'Label'];
const results = (which) => $(`[data-results=${which}]`);

function setPlacing(which) {
  placing = which;
  document.querySelectorAll('[data-point]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.point === which));
  $('#confirm-pin').hidden = !unconfirmed[which];
  $('#confirm-pin').textContent = `Use this ${which} pin`;
  $('#map-hint').textContent = unconfirmed[which]
    ? 'Move the pin until it looks right, then confirm to fill in the address.'
    : points[which] ? `Tap the map or drag the pin to change the ${which}.`
      : which === 'start' ? 'Tap the map where you want to be picked up, or type the address below.'
        : 'Tap the map where you want to go, or type the address below.';
}
document.querySelectorAll('[data-point]').forEach((b) => { b.onclick = () => setPlacing(b.dataset.point); });

function setPin(which, latlng) {
  if (points[which]) { points[which].setLatLng(latlng); return; }
  const title = which === 'start' ? 'Start' : 'End';
  points[which] = L.marker(latlng, { draggable: true, icon: pin(which === 'start' ? 'A' : 'B', which), title })
    .on('dragend', () => pinMoved(which)).addTo(maps.post);
}

// Moving a pin never looks anything up. The passenger confirms it first.
function pinMoved(which) {
  version[which]++;
  unconfirmed[which] = true;
  results(which).replaceChildren();
  setPlacing(which);
}

function placePoint(e) {
  setPin(placing, e.latlng);
  pinMoved(placing);
}

function settle(which) {
  unconfirmed[which] = false;
  setPlacing(which === 'start' && !points.end ? 'end' : which);
}

const note = (which, message) => results(which).replaceChildren(el('p', { className: 'hint', textContent: message }));

async function lookUp(which, button, body, use) {
  const started = ++version[which];
  button.disabled = true;
  note(which, 'Looking up the address');
  try {
    const places = await api('POST', '/lookup', body);
    if (started === version[which]) use(places);
  } catch (e) {
    if (started === version[which]) note(which, e.message);
  }
  button.disabled = false;
}

// Pin to address
$('#confirm-pin').onclick = (e) => {
  const which = placing;
  lookUp(which, e.currentTarget, exact(points[which]), ([place]) => {
    if (!place) { note(which, 'No address found here. Type it yourself, or move the pin.'); return; }
    addressInput(which).value = place.address;
    note(which, 'Filled in from your pin. Edit it if it looks wrong.');
    settle(which);
  });
};

// Address to pin
function find(which) {
  const query = addressInput(which).value.trim();
  if (!query) { note(which, 'Type an address first.'); return; }
  const b = maps.post.getBounds();
  const near = [b.getWest(), b.getNorth(), b.getEast(), b.getSouth()];
  lookUp(which, $(`[data-find=${which}]`), { query, near }, (places) => {
    if (!places.length) { note(which, 'No match found. Check the address, or place the pin on the map.'); return; }
    if (places.length === 1) { choose(which, places[0]); return; }
    results(which).replaceChildren(
      el('p', { className: 'hint', textContent: 'Choose the right one:' }),
      ...places.map((p) => el('button', { type: 'button', className: 'result', textContent: p.address, onclick: () => choose(which, p) })));
  });
}
function choose(which, place) {
  version[which]++;
  addressInput(which).value = place.address;
  setPin(which, place);
  maps.post.setView(place, 16);
  note(which, 'Pin placed on the map.');
  settle(which);
}

for (const which of ['start', 'end']) {
  $(`[data-find=${which}]`).onclick = () => find(which);
  addressInput(which).addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); find(which); }
  });
  // Typing over the address counts as settling it by hand, so small corrections keep the pin where it is.
  addressInput(which).addEventListener('input', () => {
    version[which]++;
    unconfirmed[which] = false;
    setPlacing(placing);
    if (points[which]) note(which, 'The pin stays where it is. Tap Find to move it to this address.');
    else results(which).replaceChildren();
  });
}

const exact = (marker) => {
  if (!marker) return null;
  const { lat, lng } = marker.getLatLng().wrap();
  return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
};

form.addEventListener('change', () => {
  form.leavesAt.hidden = form.when.value !== 'later';
  const telegram = form.contactApp.value === 'telegram';
  $('#handle-label').textContent = telegram ? 'Telegram username' : 'Phone number';
  form.contactHandle.inputMode = telegram ? 'text' : 'tel';
  form.contactHandle.autocomplete = telegram ? 'off' : 'tel';
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const button = $('.primary', form);
  $('#form-error').textContent = '';
  button.disabled = true;
  try {
    for (const which of ['start', 'end']) {
      if (unconfirmed[which]) {
        setPlacing(which);
        throw new Error(`You moved the ${which} pin. Confirm it under the map, or type its address yourself.`);
      }
      if (!points[which]) throw new Error(`Set the ${which}: tap Find next to its address, or place its pin on the map.`);
    }
    const { id, code } = await api('POST', '/trips', {
      start: exact(points.start), end: exact(points.end),
      startLabel: form.startLabel.value, endLabel: form.endLabel.value,
      leavesNow: form.when.value === 'now', leavesAt: new Date(form.leavesAt.value).getTime(),
      offer: Number(form.offer.value), name: form.elements.name.value,
      contactApp: form.contactApp.value, contactHandle: form.contactHandle.value,
    });
    mine.save({ ...mine.all(), [id]: code });
    const start = exact(points.start);
    form.reset();
    form.dispatchEvent(new Event('change'));
    for (const k of Object.keys(points)) { points[k].remove(); delete points[k]; version[k]++; results(k).replaceChildren(); }
    setPlacing('start');
    location.hash = 'trips';
    showPage();
    maps.trips.setView(start, 12);
  } catch (err) { $('#form-error').textContent = err.message; }
  button.disabled = false;
});

// ---------- Pages ----------
let current;
function showPage() {
  const page = location.hash === '#post' ? 'post' : 'trips';
  if (page === current) return;
  current = page;
  for (const id of ['trips', 'post']) $('#page-' + id).hidden = id !== page;
  document.querySelectorAll('nav a').forEach((a) => {
    if (a.hash === '#' + page) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  scrollTo(0, 0);
  if (!maps[page]) {
    maps[page] = makeMap(page + '-map');
    if (page === 'post') maps.post.on('click', placePoint);
    else {
      markers = L.layerGroup().addTo(maps.trips);
      routeLine = L.layerGroup().addTo(maps.trips);
      maps.trips.on('moveend', showNearby);
    }
  }
  maps[page].invalidateSize();
  if (page === 'trips') loadTrips();
}
addEventListener('hashchange', showPage);
$('#refresh').onclick = loadTrips;
showPage();
