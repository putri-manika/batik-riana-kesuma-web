// Official Batik Riana Kesuma contact & social channels.
// VITE_ADMIN_WA overrides the WhatsApp number for team testing.
export const INSTAGRAM_HANDLE = '@batik.rianakesuma';
export const INSTAGRAM_URL = 'https://www.instagram.com/batik.rianakesuma/';

export const WHATSAPP_NUMBER = (import.meta.env.VITE_ADMIN_WA as string | undefined)?.replace(/\D/g, '') || '6287809500700';
export const WHATSAPP_DISPLAY = '+62 878-0950-0700';

export function whatsappUrl(text?: string) {
  const base = `https://wa.me/${WHATSAPP_NUMBER}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}
