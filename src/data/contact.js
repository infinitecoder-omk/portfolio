// New contact settings (kept separate so data/constants.js stays exactly as it was).

export const CONTACT = {
  whatsappNumber: '919130141009', // country code + number, digits only (wa.me format)
  whatsappDisplay: '+91 9130XXXXXX',
  whatsappDefaultMessage:
    "Hi Omkar, I came across your portfolio and would like to connect.",
};

// EmailJS public identifiers (safe to ship to the browser). Override via .env.
export const EMAILJS = {
  serviceId: import.meta.env.VITE_EMAILJS_SERVICE_ID || 'service_5orumwa',
  templateId: import.meta.env.VITE_EMAILJS_TEMPLATE_ID || 'template_teaxzar',
  publicKey: import.meta.env.VITE_EMAILJS_PUBLIC_KEY || 'HY1Cf24y3zUsUryZJ',
};

export const whatsappLink = (message = CONTACT.whatsappDefaultMessage) =>
  `https://wa.me/${CONTACT.whatsappNumber}?text=${encodeURIComponent(message)}`;

// "www.pracup.com" -> "https://www.pracup.com" (some project links in the data have no protocol)
export const toUrl = (url) => (!url ? '' : /^https?:\/\//i.test(url) ? url : `https://${url}`);
