<script>
  let { trip, meta, children } = $props();
</script>

<article class="trip">
  <div class="top">
    <div class="route">
      <div class="stop">{trip.startLabel}</div>
      <div class="stop end">{trip.endLabel}</div>
    </div>
    <div class="price-tag">${trip.offer}</div>
  </div>
  <p class="meta">{meta}</p>
  {@render children()}
</article>
