import React, { useEffect, useMemo, useState } from 'react';
import { MessageCircle, Phone } from 'lucide-react';
import { BUSINESS_INFO } from '../data/seed';
import { ServiceCategoryDoc, SiteSettings } from '../types';
import { formatRWF, getTimeSlots, getTodayISO } from '../utils/format';
import { buildBookingMessage, buildTelHref, buildWhatsAppUrl } from '../utils/whatsapp';

interface BookingSectionProps {
  categories: ServiceCategoryDoc[];
  settings: SiteSettings;
  preselectedService: string;
}

export const BookingSection: React.FC<BookingSectionProps> = ({
  categories,
  settings,
  preselectedService,
}) => {
  const timeSlots = useMemo(() => getTimeSlots(), []);
  const minDate = useMemo(() => getTodayISO(), []);

  const serviceGroups = useMemo(() => {
    const groups: { label: string; options: { value: string; display: string }[] }[] = [];
    categories.forEach((cat) => {
      cat.groups.forEach((g) => {
        groups.push({
          label: `${cat.tab} — ${g.title}`,
          options: g.items.map((item) => {
            const value =
              g.title.toLowerCase().includes('lash')
                ? `${item.name} lash extensions`
                : item.name;
            return {
              value,
              display: `${item.name} (${formatRWF(item.price)})`,
            };
          }),
        });
      });
    });
    return groups;
  }, [categories]);

  const firstServiceValue = serviceGroups[0]?.options[0]?.value || 'Full makeup';

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [service, setService] = useState(preselectedService || firstServiceValue);
  const [date, setDate] = useState(minDate);
  const [time, setTime] = useState(timeSlots[4] || '10:00 AM');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (preselectedService) {
      setService(preselectedService);
    }
  }, [preselectedService]);

  const previewMessage = useMemo(
    () =>
      buildBookingMessage({
        name,
        phone,
        service,
        date,
        time,
        notes,
      }),
    [name, phone, service, date, time, notes]
  );

  const whatsappUrl = buildWhatsAppUrl(previewMessage, settings.whatsapp);
  const primaryPhone = settings.phones[0] || BUSINESS_INFO.primaryPhoneDisplay;
  const secondaryPhone = settings.phones[1] || BUSINESS_INFO.secondaryPhoneDisplay;
  const primaryPhoneShort = primaryPhone.replace('+250 ', '0');

  return (
    <section id="book" className="bg-white py-16 sm:py-24">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#8C6724]">
            Appointments
          </p>
          <h2 className="mt-2 font-serif-display font-semibold text-3xl sm:text-4xl text-[#161514] [text-wrap:balance]">
            Book Your <span className="italic font-medium text-[#8C6724]">Session</span>
          </h2>
          <p className="mt-3 text-base text-[#5D5A56]">
            Choose your treatment, date, and preferred time. Your request opens directly in WhatsApp with our Kigali reception team.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Booking Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
            }}
            className="lg:col-span-7 bg-white border border-[#D9D5CF] border-t-4 border-t-[#C9A15B] rounded-[2px] p-5 sm:p-8 space-y-5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label
                  htmlFor="booking-name"
                  className="block text-xs font-bold uppercase tracking-[0.14em] text-[#161514] mb-2"
                >
                  Your Name
                </label>
                <input
                  id="booking-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Aline Uwase"
                  className="w-full min-h-[48px] px-4 border border-[#D9D5CF] rounded-[2px] text-base text-[#161514] bg-white focus:border-[#C9A15B]"
                />
              </div>

              <div>
                <label
                  htmlFor="booking-phone"
                  className="block text-xs font-bold uppercase tracking-[0.14em] text-[#161514] mb-2"
                >
                  Phone (Optional)
                </label>
                <input
                  id="booking-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 0788 123 456"
                  className="w-full min-h-[48px] px-4 border border-[#D9D5CF] rounded-[2px] text-base text-[#161514] bg-white focus:border-[#C9A15B]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="booking-service"
                className="block text-xs font-bold uppercase tracking-[0.14em] text-[#161514] mb-2"
              >
                Service
              </label>
              <select
                id="booking-service"
                value={service}
                onChange={(e) => setService(e.target.value)}
                className="w-full min-h-[48px] px-4 border border-[#D9D5CF] rounded-[2px] text-base text-[#161514] bg-white focus:border-[#C9A15B]"
              >
                {serviceGroups.map((group) => (
                  <optgroup key={group.label} label={group.label}>
                    {group.options.map((opt) => (
                      <option key={`${group.label}-${opt.value}`} value={opt.value}>
                        {opt.display}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label
                  htmlFor="booking-date"
                  className="block text-xs font-bold uppercase tracking-[0.14em] text-[#161514] mb-2"
                >
                  Preferred Date
                </label>
                <input
                  id="booking-date"
                  type="date"
                  required
                  min={minDate}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full min-h-[48px] px-4 border border-[#D9D5CF] rounded-[2px] text-base text-[#161514] bg-white focus:border-[#C9A15B]"
                />
              </div>

              <div>
                <label
                  htmlFor="booking-time"
                  className="block text-xs font-bold uppercase tracking-[0.14em] text-[#161514] mb-2"
                >
                  Preferred Time
                </label>
                <select
                  id="booking-time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full min-h-[48px] px-4 border border-[#D9D5CF] rounded-[2px] text-base text-[#161514] bg-white focus:border-[#C9A15B]"
                >
                  {timeSlots.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="booking-notes"
                className="block text-xs font-bold uppercase tracking-[0.14em] text-[#161514] mb-2"
              >
                Notes (Optional)
              </label>
              <textarea
                id="booking-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Bridal party, skin sensitivity, inspiration look..."
                className="w-full p-4 border border-[#D9D5CF] rounded-[2px] text-base text-[#161514] bg-white focus:border-[#C9A15B]"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[52px] px-6 inline-flex items-center justify-center gap-2.5 bg-[#1FA855] hover:bg-[#178A44] text-white text-xs sm:text-sm font-bold uppercase tracking-[0.14em] rounded-[2px] transition-colors"
            >
              <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>Send booking on WhatsApp</span>
            </button>
          </form>

          {/* Live WhatsApp Preview & Payment/Call Info */}
          <div className="lg:col-span-5 space-y-6">
            {/* Green Chat Bubble Preview */}
            <div className="bg-[#EFEEEC] border border-[#D9D5CF] rounded-[2px] p-5 sm:p-6">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#161514]">
                <MessageCircle className="w-4 h-4 text-[#1FA855]" aria-hidden="true" />
                <span>Live WhatsApp Message Preview</span>
              </div>

              <div className="mt-4 bg-[#DCF8C6] border border-[#1FA855]/30 rounded-[4px] p-4 shadow-xs">
                <pre className="font-sans-body text-sm text-[#161514] whitespace-pre-wrap leading-relaxed break-words">
                  {previewMessage}
                </pre>
              </div>
            </div>

            {/* Payment Note & Call Buttons */}
            <div className="bg-white border border-[#D9D5CF] rounded-[2px] p-5 sm:p-6 space-y-4">
              <h3 className="font-serif-display font-semibold text-xl text-[#161514]">
                Booking &amp; Payment
              </h3>
              <p className="text-sm sm:text-base text-[#5D5A56] leading-relaxed">
                No payment online. Once we confirm your booking, you pay directly with our team, arranged on WhatsApp or by phone.
              </p>

              <div className="pt-2 space-y-3">
                <a
                  href={buildTelHref(primaryPhone)}
                  className="w-full min-h-[48px] px-5 inline-flex items-center justify-center gap-2 bg-[#0B0B0B] hover:bg-[#161514] text-white text-xs font-bold uppercase tracking-[0.14em] rounded-[2px] transition-colors"
                >
                  <Phone className="w-4 h-4 text-[#C9A15B]" aria-hidden="true" />
                  <span>Call {primaryPhoneShort}</span>
                </a>

                {secondaryPhone && (
                  <p className="text-center text-sm text-[#5D5A56]">
                    Second line:{' '}
                    <a
                      href={buildTelHref(secondaryPhone)}
                      className="font-bold text-[#161514] hover:text-[#8C6724] underline underline-offset-4"
                    >
                      {secondaryPhone}
                    </a>
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
