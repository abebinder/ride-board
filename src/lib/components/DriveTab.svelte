<script>
  import { tick, untrack } from 'svelte';
  import { goto } from '$app/navigation';
  import { distanceMarkers, fitTrip, tripMarkers } from '#lib/map.js';
  import { distance, fetchTrips, findMine } from '#lib/trips.js';
  import MapView from './MapView.svelte';
  import TripCard from './TripCard.svelte';
  import TripDetail from './TripDetail.svelte';

  let { active, tripId } = $props();

  let trips = $state.raw([]);
  let loaded = $state(false);
  let problem = $state('');
  let map = $state.raw();
  let bounds = $state.raw(); // the part of the map the driver is looking at

  // Someone waiting for a ride isn't driving, so this tab is closed while their trip is up.
  const blocked = $derived(!problem && !!findMine(trips));
  const open = $derived(tripId ? trips.find((t) => t.id === tripId) : undefined);
  const nearby = $derived(trips.filter((t) => bounds?.contains(t.start)));

  async function load() {
    try { trips = await fetchTrips(); problem = ''; } catch (e) { problem = e.message; }
    loaded = true;
  }
  $effect(() => { if (active) untrack(load); }); // each time the tab is opened

  $effect(() => {
    if (!map) return;
    const look = () => { bounds = map.getBounds(); };
    look();
    map.on('moveend', look);
  });

  // Distances on the map with the list, or A and B for the open trip.
  $effect(() => {
    if (!map) return;
    const markers = open ? tripMarkers(open) : distanceMarkers(trips, (t) => goto('/drive/' + t.id));
    markers.addTo(map);
    return () => markers.remove();
  });

  // Opening a trip zooms to it. Going back returns to the same spot on the map and in the list.
  let before = null;
  let listScroll = 0;
  $effect.pre(() => { if (open && !before) listScroll = scrollY; });
  $effect(() => {
    if (!map || !active) return;
    if (open) {
      before ??= { center: map.getCenter(), zoom: map.getZoom() };
      fitTrip(map, open);
      scrollTo(0, 0);
    } else if (before) {
      map.setView(before.center, before.zoom, { animate: false });
      before = null;
      tick().then(() => scrollTo(0, listScroll));
    }
  });
</script>

{#if !loaded}
  <p class="empty" role="status">Loading trips</p>
{:else if blocked}
  <div id="drive-blocked">
    <h2>You have a trip posted</h2>
    <p class="hint">This tab is for drivers. To look for passengers, remove your trip first.</p>
    <a class="primary" href="/ride">Go to my trip</a>
  </div>
{:else}
  <MapView bind:map locate />
  {#if open}
    <div id="drive-detail">
      {#key open.id}<TripDetail trip={open} />{/key}
    </div>
  {:else}
    {#if tripId && !problem}
      <p class="notice" role="status">That trip is no longer posted.</p>
    {/if}
    <div class="list-head">
      <h2 aria-live="polite">
        {#if problem}Couldn't load trips{:else}{nearby.length} {nearby.length === 1 ? 'trip' : 'trips'} here{/if}
      </h2>
      <button type="button" class="link" onclick={load}>Refresh</button>
    </div>
    {#if problem}
      <p class="empty">{problem}</p>
    {:else}
      <!-- The list leaves out the passenger's name. It's in the details. -->
      {#each nearby as trip (trip.id)}
        <TripCard {trip} meta={distance(trip)}>
          <a class="secondary" href="/drive/{trip.id}">Show details</a>
        </TripCard>
      {:else}
        <p class="empty">No trips start in this area. Move the map or zoom out to see more.</p>
      {/each}
    {/if}
  {/if}
{/if}
