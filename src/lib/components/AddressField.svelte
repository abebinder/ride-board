<script>
  let { id, label, placeholder, stop = $bindable(), onfind, ontype, onchoose } = $props();

  function onkeydown(e) {
    if (e.key === 'Enter') { e.preventDefault(); onfind(); }
  }
</script>

<div class="address">
  <label for={id}>{label}</label>
  <div class="find-row">
    <input {id} bind:value={stop.address} maxlength="200" {placeholder} autocomplete="off" enterkeyhint="search" {onkeydown} oninput={ontype}>
    <button type="button" class="secondary" disabled={stop.busy} onclick={onfind}>Find</button>
  </div>
  <div aria-live="polite">
    {#if stop.note}<p class="hint">{stop.note}</p>{/if}
    {#each stop.matches as place}
      <button type="button" class="result" onclick={() => onchoose(place)}>{place.address}</button>
    {/each}
  </div>
</div>
