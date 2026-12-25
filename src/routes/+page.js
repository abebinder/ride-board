import { redirect } from '@sveltejs/kit';

// First visit opens on the passenger tab. After that, the last tab used.
export function load() {
  redirect(307, localStorage.getItem('lastTab') === 'drive' ? '/drive' : '/ride');
}
