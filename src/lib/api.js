// Talks to the server. Errors come back with a message that can be shown to people.
export async function api(method, url, body, headers = {}) {
  let res;
  try {
    res = await fetch('/api' + url, {
      method, headers: { 'Content-Type': 'application/json', ...headers }, body: body && JSON.stringify(body),
    });
  } catch { throw new Error("Can't reach Ride Board. Check your connection and try again."); }
  const data = await res.json();
  if (!res.ok) throw new Error(data.message);
  return data;
}
