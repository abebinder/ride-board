<script>
  import { onMount } from 'svelte';
  import { makeMap } from './lib/map.js';

  // `map` is the Leaflet map, for the parent to draw on.
  let { map = $bindable(), locate = false } = $props();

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

  function findMe() {
    locating = true;
    label = 'Finding you';
    const done = (text) => { locating = false; label = text; };
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      map?.setView([coords.latitude, coords.longitude], 13);
      done('My location');
    }, () => done('Location unavailable'), { timeout: 10000 });
  }
</script>

<div class="map-wrap">
  <div class="map" bind:this={node}></div>
  {#if locate && canLocate}
    <button type="button" class="locate" disabled={locating} onclick={findMe}>{label}</button>
  {/if}
</div>
