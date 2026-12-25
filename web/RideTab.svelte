<script>
  import { untrack } from 'svelte';
  import { fetchTrips, findMine, hasPosted } from './lib/trips.js';
  import MyTrip from './MyTrip.svelte';
  import TripForm from './TripForm.svelte';

  let { active } = $props();

  let view = $state('loading'); // 'loading', 'problem', 'trip' or 'form'
  let trip = $state.raw(null); // this passenger's posted trip, if any
  let editing = $state.raw(null); // { trip, contact } while changing it
  let problem = $state('');

  async function load() {
    // Nothing to load for a first post, and don't disturb an edit in progress.
    if (editing || !hasPosted()) { view = 'form'; return; }
    view = 'loading';
    try {
      trip = findMine(await fetchTrips());
      view = trip ? 'trip' : 'form';
    } catch (e) {
      problem = e.message;
      view = 'problem';
    }
  }
  $effect(() => { if (active) untrack(load); }); // each time the tab is opened

  // Check again once the time is up, so an open page doesn't keep showing a deleted trip.
  $effect(() => {
    if (view !== 'trip') return;
    const timer = setTimeout(() => { if (active) load(); }, Math.max(trip.expiresAt - Date.now() + 1000, 15_000));
    return () => clearTimeout(timer);
  });

  function edit(contact) {
    editing = { trip, contact };
    view = 'form';
    scrollTo(0, 0);
  }

  async function finish() {
    editing = null;
    await load();
    scrollTo(0, 0);
  }
</script>

{#if view === 'loading'}
  <p class="empty" role="status">Loading your trip</p>
{:else if view === 'problem'}
  <div class="empty" role="status">
    <p>{problem}</p>
    <button type="button" class="secondary" onclick={load}>Try again</button>
  </div>
{:else if view === 'trip'}
  <MyTrip {trip} onedit={edit} onremoved={finish} />
{:else}
  <TripForm {editing} ondone={finish} />
{/if}
