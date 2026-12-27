// The ways a driver can reach a passenger, in the order the form shows them.
const phone = {
  label: 'Phone number', inputmode: 'tel', autocomplete: 'tel',
  hint: "Don't want to share your number? Use email, Telegram or a free Google Voice number.",
};
export const APPS = {
  sms: { choice: 'Text', name: 'text message', field: phone },
  whatsapp: { choice: 'WhatsApp', name: 'WhatsApp', field: phone },
  email: { choice: 'Email', name: 'email', field: { label: 'Email address', inputmode: 'email', autocomplete: 'email' } },
  telegram: { choice: 'Telegram', name: 'Telegram', field: { label: 'Telegram username', inputmode: 'text', autocomplete: 'off' } },
};

export const messageFor = (trip) =>
  `Hi ${trip.name}, I saw your trip on Ride Board: ${trip.startLabel} to ${trip.endLabel}. ` +
  `I can drive you. Does that still work?`;

// A link that opens the app with the message filled in. The driver still presses send.
export function contactLink({ app, handle }, message) {
  const m = encodeURIComponent(message);
  return {
    sms: `sms:${handle}?&body=${m}`,
    whatsapp: `https://wa.me/${handle.slice(1)}?text=${m}`,
    email: `mailto:${handle}?subject=${encodeURIComponent('Your trip on Ride Board')}&body=${m}`,
    telegram: `https://t.me/${handle}?text=${m}`,
  }[app];
}

// Uses the addresses, not the pins, so Google shows the same places the driver just read.
export const googleMapsLink = (trip) => 'https://www.google.com/maps/dir/?' +
  new URLSearchParams({ api: 1, origin: trip.startLabel, destination: trip.endLabel, travelmode: 'driving' });
