const $ = (s, root = document) => root.querySelector(s);
const APPS = { sms: 'text message', whatsapp: 'WhatsApp', email: 'email', telegram: 'Telegram' };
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

// ---------- Trips, shared by both tabs ----------
let trips = [];
async function fetchTrips() { trips = await api('GET', '/trips'); }

// One trip per passenger at a time: the newest one this phone holds a code for.
const myTrip = () => { const codes = mine.all(); return trips.find((t) => codes[t.id]); };

const miles = (t) => L.latLng(t.start).distanceTo(t.end) / 1609.34;

const distance = (t) => (miles(t) < 1 ? 'under 1 mi' : `about ${Math.round(miles(t))} mi`);

function tripCard(t, meta = `${t.name} · ${distance(t)}`) {
  return el('article', { className: 'trip' },
    el('div', { className: 'top' },
      el('div', { className: 'route' },
        el('div', { className: 'stop', textContent: t.startLabel }),
        el('div', { className: 'stop end', textContent: t.endLabel })),
      el('div', { className: 'price-tag', textContent: '$' + t.offer })),
    el('p', { className: 'meta', textContent: meta }));
}

function drawPins(layer, t) {
  layer.clearLayers();
  L.marker(t.start, { icon: pin('A', 'start'), title: 'Start' }).addTo(layer);
  L.marker(t.end, { icon: pin('B', 'end'), title: 'End' }).addTo(layer);
}

function errorLine() {
  const p = el('p', { className: 'error', hidden: true });
  p.setAttribute('role', 'alert');
  return p;
}
const run = (button, error, fn) => async () => {
  button.disabled = true;
  error.hidden = true;
  try { await fn(); } catch (e) { error.textContent = e.message; error.hidden = false; }
  button.disabled = false;
};

// ---------- I'm driving ----------
let markers; // a price for each trip, shown with the list
let detailPins; // start and end of the open trip
let detailId = null; // from the address: #drive is the list, #drive/<id> is one trip
let listView = null; // where the list was, to return to after closing a trip

async function showDrive() {
  let problem;
  try { await fetchTrips(); } catch (e) { problem = e; }
  // Someone waiting for a ride isn't driving, so this tab is closed while their trip is up.
  const blocked = !problem && !!myTrip();
  $('#drive-blocked').hidden = !blocked;
  $('#drive-open').hidden = blocked;
  if (blocked || current !== 'drive') return;
  if (!maps.drive) {
    maps.drive = makeMap('drive-map');
    markers = L.layerGroup().addTo(maps.drive);
    detailPins = L.layerGroup().addTo(maps.drive);
    maps.drive.on('moveend', showNearby);
  }
  maps.drive.invalidateSize();
  if (problem) {
    $('#drive-list').hidden = false;
    $('#drive-detail').hidden = true;
    $('#count').textContent = "Couldn't load trips";
    $('#list').replaceChildren(el('p', { className: 'empty', textContent: problem.message }));
    return;
  }
  markers.clearLayers();
  for (const t of trips) {
    L.marker(t.start, { icon: pin('$' + t.offer, 'price'), title: t.startLabel + ' to ' + t.endLabel })
      .on('click', () => { location.hash = 'drive/' + t.id; }).addTo(markers);
  }
  renderDrive();
}

// Shows the list, or one trip's details in its place.
function renderDrive() {
  const map = maps.drive;
  if (!map || $('#drive-open').hidden) return;
  const t = detailId && trips.find((x) => x.id === detailId);
  const scroll = scrollY;
  $('#drive-list').hidden = !!t;
  $('#drive-detail').hidden = !t;
  $('#drive-notice').hidden = !detailId || !!t;
  detailPins.clearLayers();
  if (t) {
    listView ??= { center: map.getCenter(), zoom: map.getZoom(), scroll };
    markers.remove();
    drawPins(detailPins, t);
    map.fitBounds([t.start, t.end], { padding: [45, 45], maxZoom: 16, animate: false });
    $('#drive-detail').replaceChildren(...tripDetail(t));
    scrollTo(0, 0);
    return;
  }
  markers.addTo(map);
  if (listView) map.setView(listView.center, listView.zoom, { animate: false });
  showNearby();
  if (listView) scrollTo(0, listView.scroll);
  listView = null;
}

// "Nearby" is whatever part of the map the driver is looking at.
function showNearby() {
  if (!$('#drive-detail').hidden) return;
  const bounds = maps.drive.getBounds();
  const shown = trips.filter((t) => bounds.contains(t.start));
  $('#count').textContent = shown.length === 1 ? '1 trip here' : `${shown.length} trips here`;
  $('#list').replaceChildren(...(shown.length ? shown.map(listCard)
    : [el('p', { className: 'empty', textContent: 'No trips start in this area. Move the map or zoom out to see more.' })]));
}

// The list leaves out the passenger's name. It's in the details.
function listCard(t) {
  const c = tripCard(t, distance(t));
  c.append(el('a', { className: 'secondary', href: '#drive/' + t.id, textContent: 'Show details' }));
  return c;
}

function tripDetail(t) {
  const c = tripCard(t);
  $('.meta', c).after(el('p', { className: 'meta', textContent: `Prefers ${APPS[t.contactApp]}` }));
  const error = errorLine();
  // The number is only fetched when the driver asks for it.
  const contact = el('button', { type: 'button', className: 'primary', textContent: `Contact ${t.name}` });
  contact.onclick = run(contact, error, async () => {
    const info = await api('GET', `/trips/${t.id}/contact`);
    contact.remove();
    c.append(contactPanel(t, info));
  });
  const point = (p) => `${p.lat},${p.lng}`;
  const google = el('a', {
    className: 'secondary', target: '_blank', rel: 'noopener noreferrer', textContent: 'Open in Google Maps',
    href: 'https://www.google.com/maps/dir/?' + new URLSearchParams({ api: 1, origin: point(t.start), destination: point(t.end), travelmode: 'driving' }),
  });
  c.append(el('div', { className: 'actions' }, contact, google), error);
  return [el('a', { className: 'back', href: '#drive', textContent: '\u2190 Back to trips' }), c];
}

function contactPanel(t, { app, handle }) {
  const message = `Hi ${t.name}, I saw your trip on Ride Board: ${t.startLabel} to ${t.endLabel}, ` +
    `$${t.offer}. I can drive you. Does that still work?`;
  const m = encodeURIComponent(message);
  const link = {
    whatsapp: `https://wa.me/${handle.slice(1)}?text=${m}`,
    telegram: `https://t.me/${handle}?text=${m}`,
    sms: `sms:${handle}?&body=${m}`,
    email: `mailto:${handle}?subject=${encodeURIComponent('Your trip on Ride Board')}&body=${m}`,
  }[app];
  const shown = app === 'telegram' ? '@' + handle : handle;
  const open = el('a', { className: 'primary', href: link, textContent: `Open ${APPS[app]}` });
  if (link.startsWith('https:')) { open.target = '_blank'; open.rel = 'noopener'; }
  return el('div', { className: 'contact' },
    el('p', {}, el('strong', { textContent: `${APPS[app][0].toUpperCase()}${APPS[app].slice(1)}: ${shown}` })),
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

// ---------- I need a ride ----------
let editing = null; // the trip being edited, if any
let minePins;
let expiryTimer;

function showOnly(id) {
  for (const x of ['ride-status', 'my-trip', 'form']) $('#' + x).hidden = x !== id;
}

async function showRide() {
  // Nothing to load for a first post, and don't disturb an edit in progress.
  if (editing || !Object.keys(mine.all()).length) { showForm(); return; }
  $('#ride-status').textContent = 'Loading your trip';
  showOnly('ride-status');
  try {
    await fetchTrips();
  } catch (e) {
    const retry = el('button', { type: 'button', className: 'secondary', textContent: 'Try again', onclick: showRide });
    $('#ride-status').replaceChildren(el('p', { textContent: e.message }), retry);
    return;
  }
  const t = myTrip();
  if (t) showMyTrip(t); else showForm();
}

function showMyTrip(t) {
  showOnly('my-trip');
  const until = new Date(t.expiresAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  $('#my-trip-hint').textContent = `Drivers can see it until ${until}. They'll contact you by ${APPS[t.contactApp]}.`;
  // Check again once the time is up, so an open page doesn't keep showing a deleted trip.
  clearTimeout(expiryTimer);
  expiryTimer = setTimeout(() => {
    if (current === 'ride' && !editing) showRide();
  }, Math.max(t.expiresAt - Date.now() + 1000, 15_000));
  if (!maps.mine) {
    maps.mine = makeMap('mine-map');
    minePins = L.layerGroup().addTo(maps.mine);
  }
  maps.mine.invalidateSize();
  drawPins(minePins, t);
  maps.mine.fitBounds([t.start, t.end], { padding: [45, 45], maxZoom: 16, animate: false });

  const error = errorLine();
  const edit = el('button', { type: 'button', className: 'primary', textContent: 'Edit' });
  edit.onclick = run(edit, error, async () => startEdit(t, await api('GET', `/trips/${t.id}/contact`)));
  const remove = el('button', { type: 'button', className: 'secondary danger', textContent: 'Remove' });
  remove.onclick = run(remove, error, async () => {
    await api('DELETE', '/trips/' + t.id, null, { 'X-Edit-Code': mine.all()[t.id] });
    const rest = mine.all();
    delete rest[t.id];
    mine.save(rest);
    await showRide();
    scrollTo(0, 0);
  });
  const c = tripCard(t);
  c.append(el('div', { className: 'actions' }, edit, remove), error);
  $('#my-trip-card').replaceChildren(c);
}

function showForm() {
  showOnly('form');
  if (!maps.form) {
    maps.form = makeMap('form-map');
    maps.form.on('click', placePoint);
  }
  maps.form.invalidateSize();
  $('#form-title').textContent = editing ? 'Edit your trip' : 'Post your trip';
  $('#submit').textContent = editing ? 'Save changes' : 'Post trip';
  $('#cancel-edit').hidden = !editing;
}

function startEdit(t, { app, handle }) {
  clearForm();
  editing = t;
  showForm();
  form.startLabel.value = t.startLabel;
  form.endLabel.value = t.endLabel;
  form.offer.value = t.offer;
  form.elements.name.value = t.name;
  form.contactApp.value = app;
  form.contactHandle.value = handle;
  form.dispatchEvent(new Event('change'));
  setPin('start', t.start);
  setPin('end', t.end);
  setPlacing('start');
  maps.form.fitBounds([t.start, t.end], { padding: [45, 45], maxZoom: 16, animate: false });
  scrollTo(0, 0);
}

function clearForm() {
  editing = null;
  form.reset();
  form.dispatchEvent(new Event('change'));
  $('#form-error').textContent = '';
  for (const which of ['start', 'end']) {
    points[which]?.remove();
    delete points[which];
    unconfirmed[which] = false;
    version[which]++;
    results(which).replaceChildren();
  }
  setPlacing('start');
}
$('#cancel-edit').onclick = () => { clearForm(); showRide(); scrollTo(0, 0); };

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
    .on('dragend', () => pinMoved(which)).addTo(maps.form);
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
  const b = maps.form.getBounds();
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
  maps.form.setView(place, 16);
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
  const [label, inputMode, autocomplete] = {
    telegram: ['Telegram username', 'text', 'off'],
    email: ['Email address', 'email', 'email'],
  }[form.contactApp.value] || ['Phone number', 'tel', 'tel'];
  $('#handle-label').textContent = label;
  Object.assign(form.contactHandle, { inputMode, autocomplete });
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const button = $('#submit');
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
    const trip = {
      start: exact(points.start), end: exact(points.end),
      startLabel: form.startLabel.value, endLabel: form.endLabel.value,
      offer: Number(form.offer.value), name: form.elements.name.value,
      contactApp: form.contactApp.value, contactHandle: form.contactHandle.value,
    };
    if (editing) {
      await api('PUT', '/trips/' + editing.id, trip, { 'X-Edit-Code': mine.all()[editing.id] });
    } else {
      const { id, code } = await api('POST', '/trips', trip);
      mine.save({ ...mine.all(), [id]: code });
    }
    clearForm();
    await showRide();
    scrollTo(0, 0);
  } catch (err) { $('#form-error').textContent = err.message; }
  button.disabled = false;
});

// ---------- Tabs ----------
let current;
function showPage() {
  // First visit opens on the passenger tab. After that, the last tab used.
  const [asked, id] = location.hash.slice(1).split('/');
  const page = ['ride', 'drive'].includes(asked) ? asked : localStorage.getItem('lastTab') === 'drive' ? 'drive' : 'ride';
  detailId = (page === 'drive' && id) || null;
  if (page === current) { if (page === 'drive') renderDrive(); return; }
  current = page;
  localStorage.setItem('lastTab', page);
  for (const id of ['ride', 'drive']) $('#page-' + id).hidden = id !== page;
  document.querySelectorAll('nav a').forEach((a) => {
    if (a.hash === '#' + page) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  scrollTo(0, 0);
  if (page === 'ride') showRide(); else showDrive();
}
addEventListener('hashchange', showPage);
$('#refresh').onclick = showDrive;
showPage();

if (CONFIG.contactEmail) {
  const link = $('#contact-us a');
  link.textContent = CONFIG.contactEmail;
  link.href = `mailto:${CONFIG.contactEmail}`;
  $('#contact-us').hidden = false;
}
