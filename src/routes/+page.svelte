<script>
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';

  // First visit opens on the passenger tab. After that, the last tab used.
  onMount(() => { goto(localStorage.getItem('lastTab') === 'drive' ? '/drive' : '/ride', { replaceState: true }); });
</script>
