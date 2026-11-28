/**
 * Formats an integer amount in Rwandan Francs.
 * A price of 0 (or negative/NaN) renders as "Ask for price".
 */
export function formatRWF(price: number): string {
  if (!Number.isFinite(price) || price <= 0) {
    return 'Ask for price';
  }
  return `${Math.round(price).toLocaleString('en-US')} RWF`;
}

/**
 * Formats raw numeric input into a live comma-separated string like "12,000".
 */
export function formatLiveNumberInput(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  return Number(digits).toLocaleString('en-US');
}

export function parseNumberInput(raw: string): number {
  const digits = raw.replace(/\D/g, '');
  return digits ? Number(digits) : 0;
}

/**
 * Formats YYYY-MM-DD into a human-friendly date such as "Saturday, 5 December".
 */
export function formatBookingDate(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return isoDate;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);
}

export function getTodayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Generates 30-minute appointment slots from 8:00 AM to 8:30 PM.
 */
export function getTimeSlots(): string[] {
  const slots: string[] = [];
  for (let hour = 8; hour <= 20; hour += 1) {
    for (const minute of [0, 30]) {
      if (hour === 20 && minute > 30) continue;
      const period = hour >= 12 ? 'PM' : 'AM';
      const displayHour = hour > 12 ? hour - 12 : hour;
      const displayMin = String(minute).padStart(2, '0');
      slots.push(`${displayHour}:${displayMin} ${period}`);
    }
  }
  return slots;
}
