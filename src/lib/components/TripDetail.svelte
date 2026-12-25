<script>
  import { APPS, contactLink, googleMapsLink, messageFor } from '#lib/contact.js';
  import { distance, fetchContact } from '#lib/trips.js';
  import CopyButton from './CopyButton.svelte';
  import TripCard from './TripCard.svelte';

  let { trip } = $props();
  let contact = $state(null); // only fetched when the driver asks for it
  let busy = $state(false);
  let error = $state('');

  const message = $derived(messageFor(trip));
  const link = $derived(contact && contactLink(contact, message));
  const handle = $derived(contact?.app === 'telegram' ? '@' + contact.handle : contact?.handle);
  const newTab = $derived(link?.startsWith('https:') ? { target: '_blank', rel: 'noopener' } : {});

  async function showContact() {
    busy = true;
    error = '';
    try { contact = await fetchContact(trip.id); } catch (e) { error = e.message; }
    busy = false;
  }
</script>

<!-- No reset: DriveTab scrolls back to where the driver was in the list. -->
<a class="back" href="/drive" data-sveltekit-reset="false">← Back to trips</a>
<TripCard {trip} meta="{trip.name} · {distance(trip)}">
  <p class="meta">Prefers {APPS[trip.contactApp].name}</p>
  <div class="actions">
    {#if !contact}
      <button type="button" class="primary" disabled={busy} onclick={showContact}>Contact {trip.name}</button>
    {/if}
    <a class="secondary" href={googleMapsLink(trip)} target="_blank" rel="noopener noreferrer">Open in Google Maps</a>
  </div>
  {#if error}<p class="error" role="alert">{error}</p>{/if}

  {#if contact}
    <div class="contact">
      <p><strong>{APPS[contact.app].choice}: {handle}</strong></p>
      <p>{message}</p>
      <div class="actions">
        <a class="primary" href={link} {...newTab}>Open {APPS[contact.app].name}</a>
        <CopyButton label="Copy message" value={message} />
        <CopyButton label="Copy contact" value={handle} />
      </div>
    </div>
  {/if}
</TripCard>
