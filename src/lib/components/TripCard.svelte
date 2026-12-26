<script>
  import { postedAgo } from '#lib/trips.js';

  let { trip, meta, children } = $props();
  let now = $state(Date.now());

  // Keep the time right while the page stays open.
  $effect(() => {
    const timer = setInterval(() => { now = Date.now(); }, 60_000);
    return () => clearInterval(timer);
  });
</script>

<article class="trip">
  <div class="top">
    <div class="route">
      <div class="stop">{trip.startLabel}</div>
      <div class="stop end">{trip.endLabel}</div>
    </div>
    <div class="price-tag">${trip.offer}</div>
  </div>
  <p class="meta">{meta} · {postedAgo(trip, now)}</p>
  {@render children()}
</article>
