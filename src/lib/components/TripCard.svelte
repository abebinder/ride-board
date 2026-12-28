<script>
  import { distance, postedAgo } from '#lib/trips.js';

  let { trip, children } = $props();
  let now = $state(Date.now());

  // Keep the time right while the page stays open.
  $effect(() => {
    const timer = setInterval(() => { now = Date.now(); }, 60_000);
    return () => clearInterval(timer);
  });
</script>

<article class="trip">
  <div class="route">
    <div class="stop">{trip.startLabel}</div>
    <div class="stop end">{trip.endLabel}</div>
  </div>
  <p class="meta">{distance(trip)} · {postedAgo(trip, now)}</p>
  {@render children()}
</article>
