<script>
  import { APPS } from './lib/contact.js';
  import { fitTrip, tripMarkers } from './lib/map.js';
  import { distance, fetchContact, removeTrip } from './lib/trips.js';
  import MapView from './MapView.svelte';
  import TripCard from './TripCard.svelte';

  let { trip, onedit, onremoved } = $props();
  let map = $state.raw();
  let busy = $state(false);
  let error = $state('');

  const until = $derived(new Date(trip.expiresAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }));

  $effect(() => {
    if (!map) return;
    const markers = tripMarkers(trip).addTo(map);
    fitTrip(map, trip);
    return () => markers.remove();
  });

  async function run(action) {
    busy = true;
    error = '';
    try { await action(); } catch (e) { error = e.message; }
    busy = false;
  }
  const edit = () => run(async () => onedit(await fetchContact(trip.id)));
  const remove = () => run(async () => { await removeTrip(trip.id); await onremoved(); });
</script>

<div id="my-trip">
  <h2>Your trip is posted</h2>
  <p class="hint">Drivers can see it until {until}. They'll contact you by {APPS[trip.contactApp].name}.</p>
  <MapView bind:map />
  <div id="my-trip-card">
    <TripCard {trip} meta="{trip.name} · {distance(trip)}">
      <div class="actions">
        <button type="button" class="primary" disabled={busy} onclick={edit}>Edit</button>
        <button type="button" class="secondary danger" disabled={busy} onclick={remove}>Remove</button>
      </div>
      {#if error}<p class="error" role="alert">{error}</p>{/if}
    </TripCard>
  </div>
</div>
