<script>
  import { page } from '$app/state';
</script>

<div class="empty" role="status">
  <p>{page.status === 404 ? "There's nothing at this address." : page.error.message}</p>
  <a class="secondary" href="/">Go to Ride Board</a>
</div>
