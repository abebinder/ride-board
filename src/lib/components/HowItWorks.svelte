<script>
  import { CONTACT_EMAIL } from '$app/env/public';
</script>

<footer>
  <details>
    <summary>How this works</summary>
    <p>Need a ride? Post where you're going. Drivers who see it contact you by text, WhatsApp, email or Telegram, and the two of you agree on the price and pickup.</p>
    <ul>
      <li>Ride Board is a free bulletin board. It doesn't provide rides, set prices or take a cut.</li>
      <li>Nobody here is checked: not drivers, passengers, cars, licenses or insurance. Use your own judgment.</li>
      <li>Any ride is arranged directly between the two of you, at your own risk. Following the law is up to you.</li>
      <li>Drivers: taking money for a ride may require a permit and special insurance.</li>
      <li>Trips are public. Anyone can see the addresses, first name and contact details in a post.</li>
      <li>Posts are deleted after 8 hours, or sooner if you remove them.</li>
      <li>You must be 18 or older to use Ride Board.</li>
    </ul>
    {#if CONTACT_EMAIL}
      <p>Questions, or a post that should come down? Email <a href="mailto:{CONTACT_EMAIL}">{CONTACT_EMAIL}</a>.</p>
    {/if}
  </details>
</footer>
