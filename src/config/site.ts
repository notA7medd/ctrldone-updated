import { assistantApi, brand, domain } from './domain.mjs';
export const SITE = {
  name: brand,
  tagline: 'We build the software and systems your business runs on.',
  description:
    'ctrldone is a digital agency in Cairo, Egypt. We combine web design and development with cybersecurity, digital marketing, AI automation, data analytics and cloud networking.',
  email: '', // Project enquiries go to WhatsApp.
  supportEmail: 'support@' + domain,
  securityEmail: 'security@' + domain,
  // Cal.com or Calendly link. While empty, the “Book a call” buttons stay hidden.
  bookingUrl: 'https://cal.com/a7medmostafa/30min',
  whatsapp: '201203335020', // international format, digits only
  location: 'Cairo, Egypt',
  assistantApi,
};

export const NAV = [
  { href: '/', label: 'Home' },
  { href: '/services/', label: 'Services' },
  { href: '/work/', label: 'Work' },
  { href: '/about/', label: 'About' },
  { href: '/contact/', label: 'Contact' },
];
