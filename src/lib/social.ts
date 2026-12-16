// TODO-UPDATE-COMMENT: the WhatsApp default is now a fake placeholder number, not the shop's official one
// ---
// Official Batik Riana Kesuma contact & social channels.
// VITE_ADMIN_WA overrides the WhatsApp number for team testing.
export const INSTAGRAM_HANDLE = '@batik.rianakesuma';
export const INSTAGRAM_URL = 'https://www.instagram.com/batik.rianakesuma/';

export const WHATSAPP_NUMBER = (import.meta.env.VITE_ADMIN_WA as string | undefined)?.replace(/\D/g, '') || '6280000000000';
export const WHATSAPP_DISPLAY = `+${WHATSAPP_NUMBER.slice(0, 2)} ${WHATSAPP_NUMBER.slice(2, 5)}-${WHATSAPP_NUMBER.slice(5, 9)}-${WHATSAPP_NUMBER.slice(9)}`;

export function whatsappUrl(text?: string) {
  const base = `https://wa.me/${WHATSAPP_NUMBER}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}
