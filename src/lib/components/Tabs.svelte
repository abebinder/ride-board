<script>
  import 'leaflet/dist/leaflet.css';
  import DriveTab from './DriveTab.svelte';
  import RideTab from './RideTab.svelte';

  let { tab, tripId } = $props();
</script>

<!-- Both tabs stay in place, so a half-filled form survives a look at the other tab. -->
<section hidden={tab !== 'ride'}><RideTab active={tab === 'ride'} /></section>
<section hidden={tab !== 'drive'}><DriveTab active={tab === 'drive'} {tripId} /></section>
