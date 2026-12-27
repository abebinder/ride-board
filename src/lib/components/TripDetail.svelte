<script>
  import { onMount } from 'svelte';
  import { APPS, contactLink, googleMapsLink, messageFor } from '#lib/contact.js';
  import { distance, fetchContact } from '#lib/trips.js';
  import CopyButton from './CopyButton.svelte';
  import TripCard from './TripCard.svelte';

  let { trip } = $props();
  let contact = $state(null); // not in the list of trips, so it's fetched when the trip is opened
  let error = $state('');

  const message = $derived(messageFor(trip));
  const link = $derived(contact && contactLink(contact, message));
  const handle = $derived(contact?.app === 'telegram' ? '@' + contact.handle : contact?.handle);
  const newTab = $derived(link?.startsWith('https:') ? { target: '_blank', rel: 'noopener' } : {});

  async function loadContact() {
    error = '';
    try { contact = await fetchContact(trip.id); } catch (e) { error = e.message; }
  }
  onMount(loadContact);
</script>

<!-- No reset: DriveTab scrolls back to where the driver was in the list. -->
<a class="back" href="/drive" data-sveltekit-reset="false">← Back to trips</a>
<TripCard {trip} meta="{trip.name} · {distance(trip)}">
  <div class="actions">
    <a class="secondary" href={googleMapsLink(trip)} target="_blank" rel="noopener noreferrer">Open in Google Maps</a>
  </div>

  <div class="contact">
    {#if contact}
      <p><strong>{APPS[contact.app].choice}: {handle}</strong></p>
      <p>{message}</p>
      <div class="actions">
        <a class="primary" href={link} {...newTab}>Open {APPS[contact.app].name}</a>
        <CopyButton label="Copy message" value={message} />
        <CopyButton label="Copy contact" value={handle} />
      </div>
    {:else if error}
      <p class="error" role="alert">{error}</p>
      <button type="button" class="secondary" onclick={loadContact}>Try again</button>
    {:else}
      <p class="hint" role="status">Loading contact details</p>
    {/if}
  </div>
</TripCard>
