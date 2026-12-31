export function initGuestPersonalization(): string {
  const params = new URLSearchParams(window.location.search);
  const rawGuest = params.get('to');
  const guestName = rawGuest ? rawGuest.trim().slice(0, 80) : '';

  const gateGuestEl = document.getElementById('gate-guest-name');
  const rsvpNameInput = document.getElementById('rsvp-name') as HTMLInputElement | null;

  if (guestName && gateGuestEl) {
    gateGuestEl.textContent = guestName;
  }
  if (guestName && rsvpNameInput && !rsvpNameInput.value) {
    rsvpNameInput.value = guestName;
  }

  return guestName;
}
