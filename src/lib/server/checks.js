// Checks what people send. Each check returns the cleaned-up value, or stops with a message to show them.
import { error } from '@sveltejs/kit';

export async function readBody(request) {
  const raw = await request.text();
  if (raw.length > 10_000) error(413, 'That post is too large.');
  let body;
  try { body = JSON.parse(raw); } catch { /* handled below */ }
  if (!body || typeof body !== 'object') error(400, 'That request could not be read.');
  return body;
}

export function checkText(value, field, max) {
  const s = typeof value === 'string' ? value.trim() : '';
  if (!s) error(400, `Add ${field}.`);
  if (s.length > max) error(400, `Shorten ${field} to ${max} characters.`);
  return s;
}

export function checkPoint(p, field) {
  const ok = p && Number.isFinite(p.lat) && Number.isFinite(p.lng) &&
    Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180;
  if (!ok) error(400, `Choose ${field} on the map.`);
  return { lat: p.lat, lng: p.lng };
}

function checkContact(app, raw) {
  const handle = checkText(raw, 'your contact details', 100);
  if (app === 'telegram') {
    const user = handle.replace(/^@/, '');
    if (!/^[A-Za-z][A-Za-z0-9_]{3,31}$/.test(user)) error(400, 'Enter a valid Telegram username.');
    return user;
  }
  if (app === 'email') {
    if (!/^[A-Za-z0-9._+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/.test(handle)) error(400, 'Enter a valid email address.');
    return handle;
  }
  if (!['sms', 'whatsapp'].includes(app)) error(400, 'Choose how drivers should contact you.');
  let digits = handle.replace(/\D/g, '');
  if (!handle.startsWith('+') && digits.length === 10) digits = '1' + digits;
  if (digits.length < 8 || digits.length > 15) {
    error(400, 'Enter a full phone number. Outside the US, start with + and the country code.');
  }
  return '+' + digits;
}

export function checkTrip(b) {
  const start = checkPoint(b.start, 'a start point');
  const end = checkPoint(b.end, 'an end point');
  const startLabel = checkText(b.startLabel, 'the start address', 200);
  const endLabel = checkText(b.endLabel, 'the end address', 200);
  if (!Number.isInteger(b.offer) || b.offer < 1 || b.offer > 9999) {
    error(400, 'Enter an offer in whole dollars, from 1 to 9999.');
  }
  const name = checkText(b.name, 'your first name', 30);
  const contactHandle = checkContact(b.contactApp, b.contactHandle);
  return { start, startLabel, end, endLabel, offer: b.offer, name, contactApp: b.contactApp, contactHandle };
}
