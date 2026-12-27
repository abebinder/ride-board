<script>
  import '../style.css';
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HowItWorks from '#lib/components/HowItWorks.svelte';

  let { children } = $props();

  // The server sends everything but the tabs, so search engines have something to read. The tabs are drawn in the
  // browser only, because the map and the saved edit codes don't exist on the server.
  let Tabs = $state.raw();
  onMount(async () => { Tabs = (await import('#lib/components/Tabs.svelte')).default; });

  const tab = $derived(page.error ? null : { '/ride': 'ride', '/drive/[[trip]]': 'drive' }[page.route.id]);

  const title = $derived(tab === 'drive' ? 'Trips near you | Ride Board' : "Need a ride? Post where you're going | Ride Board");

  $effect(() => { if (tab) localStorage.setItem('lastTab', tab); });
</script>

<svelte:head>
  <title>{title}</title>
</svelte:head>

<header>
  <h1>Ride Board</h1>
  <nav>
    <a href="/ride" aria-current={tab === 'ride' ? 'page' : undefined}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/></svg>
      I need a ride
    </a>
    <a href="/drive" aria-current={tab === 'drive' ? 'page' : undefined}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17v-4l2.2-5.6A2 2 0 0 1 7 6h10a2 2 0 0 1 1.8 1.4L21 13v4zM3.5 12.5h17M5 17v2M19 17v2M7 15h.01M17 15h.01"/></svg>
      I'm driving
    </a>
  </nav>
</header>

<main>
  {#if Tabs}
    <Tabs {tab} tripId={page.params.trip} />
  {:else if !page.error}
    <p class="empty" role="status">Loading</p>
  {/if}
  {@render children()}
</main>

<HowItWorks />
