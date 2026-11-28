import { BUSINESS_INFO } from '../data/seed';
import { formatBookingDate, formatRWF } from './format';

export function normalizeWhatsappNumber(input?: string): string {
  const digits = (input || BUSINESS_INFO.whatsappNumber).replace(/\D/g, '');
  return digits || BUSINESS_INFO.whatsappNumber;
}

export function buildWhatsAppUrl(message: string, whatsappNumber?: string): string {
  const num = normalizeWhatsappNumber(whatsappNumber);
  return `https://wa.me/${num}?text=${encodeURIComponent(message)}`;
}

export function buildProductOrderMessage(
  name: string,
  price: number,
  inStock: boolean
): string {
  const formattedPrice = formatRWF(price);
  if (inStock) {
    return `Hello Pretty Makeup! I'd like to order: ${name} (${formattedPrice}). Is it available?`;
  }
  return `Hello Pretty Makeup! I noticed ${name} (${formattedPrice}) is currently out of stock. Could you let me know when it will be available?`;
}

export interface BookingMessageInput {
  name: string;
  phone?: string;
  service: string;
  date: string;
  time: string;
  notes?: string;
}

export function buildBookingMessage(input: BookingMessageInput): string {
  const dateLabel = input.date ? formatBookingDate(input.date) : 'Flexible date';
  const lines = [
    "Hello Pretty Makeup! I'd like to book an appointment.",
    `Service: ${input.service || 'To be confirmed'}`,
    `Date: ${dateLabel}`,
    `Time: ${input.time || 'To be confirmed'}`,
    `Name: ${input.name.trim() || 'Guest'}`,
  ];
  if (input.phone && input.phone.trim()) {
    lines.push(`Phone: ${input.phone.trim()}`);
  }
  lines.push(`Note: ${input.notes?.trim() ? input.notes.trim() : 'None'}`);
  return lines.join('\n');
}

export function buildTelHref(phoneDisplay: string): string {
  const cleaned = phoneDisplay.replace(/[^+\d]/g, '');
  return `tel:${cleaned}`;
}
