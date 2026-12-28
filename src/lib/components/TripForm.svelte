<script>
  import { APPS } from '#lib/contact.js';
  import { findAddress, findPlaces } from '#lib/geocoder.js';
  import { exact, fitTrip, stopMarker } from '#lib/map.js';
  import { postTrip, saveTrip } from '#lib/trips.js';
  import AddressField from './AddressField.svelte';
  import MapView from './MapView.svelte';

  // `editing` is { trip, contact } when changing a posted trip, or null for a new one.
  let { editing, ondone } = $props();
  // svelte-ignore state_referenced_locally (the form is made fresh each time, so the starting value is all it needs)
  const { trip: old, contact } = editing ?? {};

  const newStop = (address = '', point = null) => ({
    address,
    point, // where the pin is
    unconfirmed: false, // pin moved, address not looked up yet
    busy: false,
    note: '', // shown under the address
    matches: [], // places to choose from
  });
  const stops = $state({ start: newStop(old?.startLabel, old?.start), end: newStop(old?.endLabel, old?.end) });
  const fields = $state({
    name: old?.name ?? '',
    contactApp: contact?.app ?? 'sms', contactHandle: contact?.handle ?? '',
  });
  let placing = $state('start'); // which pin a tap on the map moves
  let sending = $state(false);
  let error = $state('');
  let map = $state.raw();

  const handleField = $derived(APPS[fields.contactApp].field);
  const mapHint = $derived.by(() => {
    if (stops[placing].unconfirmed) return 'Move the pin until it looks right, then confirm to fill in the address.';
    if (stops[placing].point) return `Tap the map or drag the pin to change the ${placing}.`;
    return `Tap the map where you want to ${placing === 'start' ? 'be picked up' : 'go'}, or type the address below.`;
  });

  // ---------- Pins ----------
  $effect(() => {
    if (!map) return;
    map.on('click', (e) => movePin(placing, e.latlng));
    if (old) fitTrip(map, old);
  });

  const markers = {};
  $effect(() => {
    if (!map) return;
    for (const which of ['start', 'end']) {
      const { point } = stops[which];
      if (!point) continue;
      markers[which] ??= stopMarker(which, point, { draggable: true })
        .on('dragend', (e) => movePin(which, e.target.getLatLng())).addTo(map);
      markers[which].setLatLng(point);
    }
  });

  // Moving a pin doesn't look anything up. The passenger confirms it first.
  function movePin(which, point) {
    placing = which;
    change(which, { point, unconfirmed: true });
  }

  // ---------- Address lookup ----------
  const version = { start: 0, end: 0 }; // goes up on every change, so a slow lookup can't overwrite newer input

  function change(which, changes) {
    version[which]++;
    Object.assign(stops[which], { note: '', matches: [] }, changes);
  }

  function settle(which, changes) {
    change(which, { ...changes, unconfirmed: false });
    placing = which === 'start' && !stops.end.point ? 'end' : which;
  }

  // Returns the places found, or nothing if it failed or something changed meanwhile.
  async function lookUp(which, find) {
    const stop = stops[which];
    change(which, { note: 'Looking up the address', busy: true });
    const started = version[which];
    try {
      const places = await find();
      if (started === version[which]) return places;
    } catch (e) {
      if (started === version[which]) stop.note = e.message;
    } finally { stop.busy = false; }
  }

  async function pinToAddress(which) {
    const places = await lookUp(which, () => findAddress(exact(stops[which].point)));
    if (!places) return;
    if (places.length) settle(which, { address: places[0].address, note: 'Filled in from your pin. Edit it if it looks wrong.' });
    else change(which, { note: 'No address found here. Type it yourself, or move the pin.' });
  }

  // Most trips start where the passenger is, so My location fills in the start, unless they already began on it.
  function startHere({ lat, lng }) {
    if (stops.start.point || stops.start.address.trim()) return;
    movePin('start', { lat, lng });
    pinToAddress('start');
  }

  async function addressToPin(which) {
    const query = stops[which].address.trim();
    if (!query) { change(which, { note: 'Type an address first.' }); return; }
    const b = map.getBounds();
    const near = [b.getWest(), b.getNorth(), b.getEast(), b.getSouth()];
    const places = await lookUp(which, () => findPlaces(query, near));
    if (!places) return;
    if (places.length === 1) choose(which, places[0]);
    else if (places.length) change(which, { note: 'Choose the right one:', matches: places });
    else change(which, { note: 'No match found. Check the address, or place the pin on the map.' });
  }

  function choose(which, { address, lat, lng }) {
    settle(which, { address, point: { lat, lng }, note: 'Pin placed on the map.' });
    map.setView([lat, lng], 16);
  }

  // Typing over the address counts as settling it by hand, so small corrections keep the pin where it is.
  function typed(which) {
    const note = stops[which].point ? 'The pin stays where it is. Tap Find to move it to this address.' : '';
    change(which, { unconfirmed: false, note });
  }

  // ---------- Posting ----------
  function readForm() {
    for (const which of ['start', 'end']) {
      if (stops[which].unconfirmed) {
        placing = which;
        throw new Error(`You moved the ${which} pin. Confirm it under the map, or type its address yourself.`);
      }
      if (!stops[which].point) throw new Error(`Set the ${which}: tap Find next to its address, or place its pin on the map.`);
    }
    return {
      start: exact(stops.start.point), startLabel: stops.start.address,
      end: exact(stops.end.point), endLabel: stops.end.address,
      ...fields,
    };
  }

  async function onsubmit(e) {
    e.preventDefault();
    sending = true;
    error = '';
    try {
      const trip = readForm();
      if (old) await saveTrip(old.id, trip); else await postTrip(trip);
      await ondone();
    } catch (err) { error = err.message; }
    sending = false;
  }
</script>

<form novalidate {onsubmit}>
  <h2 id="form-title">{old ? 'Edit your trip' : 'Post your trip'}</h2>

  <div class="points" role="group" aria-label="Point to place on the map">
    <button type="button" data-point="start" aria-pressed={placing === 'start'} onclick={() => { placing = 'start'; }}>
      <span aria-hidden="true">A</span>Set start
    </button>
    <button type="button" data-point="end" aria-pressed={placing === 'end'} onclick={() => { placing = 'end'; }}>
      <span aria-hidden="true">B</span>Set end
    </button>
  </div>
  <MapView bind:map locate locateZoom={17} onlocate={startHere} />
  <p class="hint" aria-live="polite">{mapHint}</p>
  {#if stops[placing].unconfirmed}
    <button type="button" class="primary" id="confirm-pin" disabled={stops[placing].busy} onclick={() => pinToAddress(placing)}>Use this {placing} pin</button>
  {/if}

  <AddressField id="start-address" label="Start address" placeholder="123 Main St, Springfield" bind:stop={stops.start}
    onfind={() => addressToPin('start')} ontype={() => typed('start')} onchoose={(place) => choose('start', place)} />
  <AddressField id="end-address" label="End address" placeholder="456 Oak Ave, Springfield" bind:stop={stops.end}
    onfind={() => addressToPin('end')} ontype={() => typed('end')} onchoose={(place) => choose('end', place)} />
  <p class="hint">Drivers see these addresses and the exact pins.</p>

  <label>First name
    <input bind:value={fields.name} name="name" maxlength="30" autocomplete="given-name">
  </label>

  <fieldset>
    <legend>Drivers contact you on</legend>
    <div class="choices">
      {#each Object.entries(APPS) as [app, { choice }]}
        <label><input type="radio" name="contactApp" value={app} bind:group={fields.contactApp}><span>{choice}</span></label>
      {/each}
    </div>
  </fieldset>
  <label>{handleField.label}
    <input bind:value={fields.contactHandle} name="contactHandle" maxlength="100" inputmode={handleField.inputmode} autocomplete={handleField.autocomplete}>
  </label>
  {#if handleField.hint}<p class="hint">{handleField.hint}</p>{/if}

  <p class="error" role="alert">{error}</p>
  <button class="primary" type="submit" disabled={sending}>{old ? 'Save changes' : 'Post trip'}</button>
  {#if old}<button class="secondary" id="cancel-edit" type="button" onclick={ondone}>Cancel</button>{/if}
</form>
