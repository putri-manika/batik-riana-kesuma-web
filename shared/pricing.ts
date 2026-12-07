// Shipping rules, shared so the cart page and POST /api/orders agree on totals.
export const FREE_SHIPPING_MIN = 1_000_000;
export const SHIPPING_FEE = 25_000; // Guess: flat test rate until the courier is chosen.

export function shippingFor(subtotal: number, pickup = false) {
  return pickup || subtotal >= FREE_SHIPPING_MIN ? 0 : SHIPPING_FEE;
}

// Pre-order rule shown when a piece is sold out. Guess until the owner confirms it.
export const PREORDER = {
  days: '14 sampai 21 hari kerja',
  deposit: 'DP 50% saat pesan, sisanya sebelum barang dikirim',
};
