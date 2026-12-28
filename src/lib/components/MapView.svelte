<script>
  import { onMount } from 'svelte';
  import { followLocation, here } from '#lib/location.svelte.js';
  import { locationDot, makeMap } from '#lib/map.js';

  // `map` is the Leaflet map, for the parent to draw on. `locate` adds the My location button, which zooms in to at least
  // `locateZoom` and then calls `onlocate`.
  let { map = $bindable(), locate = false, locateZoom = 13, onlocate } = $props();

  // Phones only share location with https sites (or localhost), so hide the button elsewhere.
  const canLocate = window.isSecureContext && !!navigator.geolocation;
  let node;
  let locating = $state(false);
  let label = $state('My location');

  onMount(() => {
    const made = makeMap(node);
    map = made;
    // Leaflet has to be told when its box changes size. A hidden tab has no size, so skip those.
    const watcher = new ResizeObserver(() => { if (node.clientWidth) made.invalidateSize(); });
    watcher.observe(node);
    return () => { watcher.disconnect(); made.remove(); map = undefined; };
  });

  $effect(() => {
    if (!map || !locate || !here.fix) return;
    const dot = locationDot(here.fix).addTo(map);
    return () => dot.remove();
  });

  // The dot keeps moving after this, but the map only goes to it when the button is tapped.
  async function findMe() {
    locating = true;
    label = 'Finding you';
    try {
      await followLocation();
      map?.setView(here.fix, Math.max(map.getZoom(), locateZoom));
      label = 'My location';
      onlocate?.(here.fix);
    } catch { label = 'Location unavailable'; }
    locating = false;
  }
</script>

<div class="map-wrap">
  <div class="map" bind:this={node}></div>
  {#if locate && canLocate}
    <button type="button" class="locate" disabled={locating} onclick={findMe}>{label}</button>
  {/if}
</div>
