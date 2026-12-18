const QUESTION_RE = /\?\s*$/;

const INTENT_CUE_RE = /\b(?:apakah|apa|bagaimana|gimana|gmn|berapa|brp|kenapa|kapan|dimana|di\s+mana|siapa|boleh|bisa|rekomendasi(?:kan)?|saran(?:kan)?|cocok|pilihkan|cariin|carikan|tolong|bantu|kak|min|admin|halo|hai|cara|cuci|merawat|rawat|setrika|jemur|lerak|ukuran|size|lingkar|dada|chart|ongkir|pengiriman|kirim|retur|komplain|showroom|alamat|lokasi|preorder|pre-order|po|custom|seragam|budget|harga|murah|mahal|di\s*bawah|dibawah|stok|tersedia|habis|how|what|which|where|when|why|who|can|could|should|would|recommend|suggest|help|hello|hi|please|best|wash|care|iron|shipping|delivery|return|pickup|store|hours|price|cheap|under|below|above|around|stock|available|sizing|chest)\b/i;

const PRICE_RE = /\b(?:rp\.?\s*\d|\d+(?:[.,]\d+)?\s*(?:jt|juta|rb|ribu|k|m)\b)/i;

export type SearchIntentOptions = {
  matchCount: number;
  exactTitleMatch?: boolean;
};

/**
 * Decides whether submitting a query in the unified search bar should hand off
 * to the AI assistant instead of navigating to `/katalog?q=...`.
 */
export function shouldAskAssistant(raw: string, {matchCount, exactTitleMatch = false}: SearchIntentOptions): boolean {
  const q = raw.trim();
  if (!q) return false;
  if (matchCount === 0) return true;
  if (QUESTION_RE.test(q)) return true;
  if (PRICE_RE.test(q)) return true;
  if (INTENT_CUE_RE.test(q)) return true;
  if (!exactTitleMatch && q.split(/\s+/).length >= 5) return true;
  return false;
}

export function openAssistant(prompt?: string) {
  const text = prompt?.trim();
  window.dispatchEvent(new CustomEvent('brk:chat', {detail: text ? {prompt: text} : undefined}));
}
