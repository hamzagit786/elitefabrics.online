import React, { useMemo, useState } from 'react';
import { Clock, ExternalLink, MessageCircle, Megaphone, ShieldCheck, Sparkles } from 'lucide-react';
import { GeneralSiteSettings } from '../types/cms';
import { DEFAULT_GENERAL_SETTINGS } from '../data/cmsDefaults';

interface ContactViewProps {
  onNavigate: (view: string, idOrSlug?: string) => void;
  siteSettings?: GeneralSiteSettings;
}

export const ContactView: React.FC<ContactViewProps> = ({ onNavigate, siteSettings }) => {
  const s = siteSettings || DEFAULT_GENERAL_SETTINGS;
  const WHATSAPP_NUMBER_DISPLAY = s.contactWhatsApp || '03257833708';
  const WHATSAPP_URL = s.contactWhatsAppUrl || 'https://wa.me/923257833708';

  const [name, setName] = useState('');
  const [topic, setTopic] = useState('Brand Promotion & Collaboration');
  const [message, setMessage] = useState('');

  const whatsappMessageUrl = useMemo(() => {
    const parts = [
      `Hello Elite Fabrics,`,
      name.trim() ? `Name: ${name.trim()}` : '',
      `Topic: ${topic}`,
      message.trim() ? `\n${message.trim()}` : '',
    ].filter(Boolean);
    return `${WHATSAPP_URL}?text=${encodeURIComponent(parts.join('\n'))}`;
  }, [name, topic, message, WHATSAPP_URL]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-10">
      {/* Page Header */}
      <div className="border-b border-slate-200 pb-6 space-y-3">
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider text-[#C81E2B]">
            <MessageCircle className="w-3.5 h-3.5" />
            <span>Official WhatsApp Contact</span>
          </span>
          <span aria-hidden="true">·</span>
          <span>elitefabrics.online</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-serif-heading font-bold text-[#0F1115]">
          Contact Elite Fabrics
        </h1>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
          Connect directly with our team on WhatsApp for fashion storefront inquiries, textile guide questions, corrections, and promotional collaborations.
        </p>
      </div>

      {/* Brand Promotion Highlight Banner */}
      <section className="bg-[#0F1115] text-white rounded-2xl p-6 sm:p-10 border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-sm">
        <div className="space-y-3 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#F87171]">
            <Megaphone className="w-4 h-4" />
            <span>Brand Partnerships</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-serif-heading font-bold text-white leading-tight">
            {s.contactHeading}
          </h2>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            {s.contactDescription}
          </p>
        </div>

        <div className="shrink-0">
          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto min-h-[50px] px-6 py-3.5 bg-[#25D366] hover:bg-[#1EBE5D] text-[#052E16] text-sm font-bold rounded-lg inline-flex items-center justify-center gap-2.5 transition-colors shadow-sm whitespace-nowrap"
          >
            <MessageCircle className="w-5 h-5" />
            <span>Contact Us on WhatsApp</span>
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Direct WhatsApp Details (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex items-center gap-3">
              <img
                src={s.logoUrl || '/images/elite-fabrics-logo.png'}
                alt="Elite Fabrics logo"
                width={48}
                height={48}
                className="w-12 h-12 rounded-full object-contain shrink-0 border border-slate-200"
              />
              <div>
                <h2 className="text-base font-serif-heading font-bold text-[#0F1115]">
                  Official WhatsApp Desk
                </h2>
                <p className="text-xs text-slate-500">Fastest direct response</p>
              </div>
            </div>

            <div className="p-4 bg-[#F8F9FB] border border-slate-200 rounded-lg space-y-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block">
                WhatsApp Number
              </span>
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-2xl font-bold font-tabular text-[#0F1115] hover:text-[#16A34A] transition-colors inline-flex items-center gap-2"
              >
                {WHATSAPP_NUMBER_DISPLAY}
              </a>
            </div>

            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[46px] px-5 py-3 bg-[#25D366] hover:bg-[#1EBE5D] text-[#052E16] text-sm font-bold rounded-lg inline-flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Chat on WhatsApp ({WHATSAPP_NUMBER_DISPLAY})</span>
            </a>

            <div className="flex items-start gap-2.5 text-xs text-slate-600 pt-1">
              <Clock className="w-4 h-4 text-[#1E3A5F] shrink-0 mt-0.5" />
              <span>
                {s.contactHours}
              </span>
            </div>
          </div>

          <div className="p-5 bg-white border border-slate-200 rounded-xl text-xs text-slate-600 leading-relaxed space-y-2">
            <div className="flex items-center gap-2 text-[#0F1115] font-semibold text-sm">
              <ShieldCheck className="w-4 h-4 text-[#1E3A5F]" />
              <span>Storefront &amp; Affiliate Notice</span>
            </div>
            <p>
              Elite Fabrics showcases curated fashion and outfits alongside independent textile education guides. Orders placed through &ldquo;Shop Now&rdquo; links are fulfilled directly on Amazon.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('affiliate-disclosure')}
              className="text-[#C81E2B] font-semibold hover:underline cursor-pointer"
            >
              Read Affiliate Disclosure →
            </button>
          </div>
        </div>

        {/* Right: Quick WhatsApp Message Builder (7 cols) */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1E3A5F]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Quick Inquiry</span>
            </div>
            <h2 className="text-xl font-serif-heading font-bold text-[#0F1115]">
              Send a Direct WhatsApp Message
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Prepare your inquiry below and open it directly in WhatsApp with one tap.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="wa-name" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Your Name or Brand Name
              </label>
              <input
                id="wa-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Ayesha Khan / Studio Label"
                className="w-full px-3.5 py-2.5 bg-[#F8F9FB] border border-slate-300 rounded-md text-sm text-[#0F1115] focus:bg-white focus:outline-none focus:border-[#0F1115]"
              />
            </div>

            <div>
              <label htmlFor="wa-topic" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Inquiry Type
              </label>
              <select
                id="wa-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#F8F9FB] border border-slate-300 rounded-md text-sm text-[#0F1115] focus:bg-white focus:outline-none focus:border-[#0F1115]"
              >
                <option value="Brand Promotion & Collaboration">Brand Promotion &amp; Collaboration</option>
                <option value="Product Promotion">Product Promotion</option>
                <option value="Fashion Partnership">Fashion Partnership</option>
                <option value="General Question">General Question</option>
                <option value="Article Correction">Fabric Guide Correction</option>
              </select>
            </div>

            <div>
              <label htmlFor="wa-message" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Message
              </label>
              <textarea
                id="wa-message"
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share your brand details, promotion goals, or question..."
                className="w-full px-3.5 py-2.5 bg-[#F8F9FB] border border-slate-300 rounded-md text-sm text-[#0F1115] focus:bg-white focus:outline-none focus:border-[#0F1115]"
              />
            </div>

            <a
              href={whatsappMessageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[48px] px-5 py-3 bg-[#0F1115] hover:bg-[#1E3A5F] text-white text-sm font-bold rounded-md inline-flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#25D366]" />
              <span>Contact Us on WhatsApp</span>
              <ExternalLink className="w-4 h-4 opacity-80" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
