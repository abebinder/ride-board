<script>
  import HowItWorks from './HowItWorks.svelte';
  import RideTab from './RideTab.svelte';
  import DriveTab from './DriveTab.svelte';

  // The address says what to show: #ride, #drive, or #drive/<tripId>.
  // First visit opens on the passenger tab. After that, the last tab used.
  function readAddress() {
    const [asked, id] = location.hash.slice(1).split('/');
    const last = localStorage.getItem('lastTab') === 'drive' ? 'drive' : 'ride';
    const tab = ['ride', 'drive'].includes(asked) ? asked : last;
    return { tab, tripId: (tab === 'drive' && id) || null };
  }

  let { tab, tripId } = $state(readAddress());

  function onhashchange() {
    const next = readAddress();
    if (next.tab !== tab) scrollTo(0, 0);
    ({ tab, tripId } = next);
  }

  $effect(() => localStorage.setItem('lastTab', tab));
</script>

<svelte:window {onhashchange} />

<header>
  <h1>Ride Board</h1>
  <nav>
    <a href="#ride" aria-current={tab === 'ride' ? 'page' : undefined}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/></svg>
      I need a ride
    </a>
    <a href="#drive" aria-current={tab === 'drive' ? 'page' : undefined}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17v-4l2.2-5.6A2 2 0 0 1 7 6h10a2 2 0 0 1 1.8 1.4L21 13v4zM3.5 12.5h17M5 17v2M19 17v2M7 15h.01M17 15h.01"/></svg>
      I'm driving
    </a>
  </nav>
</header>

<!-- Both tabs stay in place, so a half-filled form survives a look at the other tab. -->
<main>
  <section hidden={tab !== 'ride'}><RideTab active={tab === 'ride'} /></section>
  <section hidden={tab !== 'drive'}><DriveTab active={tab === 'drive'} {tripId} /></section>
</main>

<HowItWorks />
