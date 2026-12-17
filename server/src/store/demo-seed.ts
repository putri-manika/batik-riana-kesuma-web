import type {Product, Size} from '../../../shared/catalog';
import {computeDiscount, type PosLineItem, type PosSale, type StockAdjustment} from '../../../shared/pos';

function ymdOf(date: Date): string {
  return `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
}

function todayAtOffsetMs(offsetMs: number): Date {
  const now = Date.now();
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const floor = start.getTime() + 60_000;
  return new Date(Math.max(floor, now - offsetMs));
}

function lineFrom(byId: Map<string, Product>, productId: string, size: Size, quantity: number): PosLineItem {
  const p = byId.get(productId);
  if (!p) throw new Error(`Missing demo seed product ${productId}`);
  return {
    productId: p.id,
    name: p.name,
    size,
    quantity,
    price: p.price,
    lineTotal: p.price * quantity,
  };
}

export function createDemoSales(products: Product[]): PosSale[] {
  const byId = new Map(products.map(p => [p.id, p]));
  const now = new Date();
  const todayYmd = ymdOf(now);
  const twoDaysAgo = new Date(Date.now() - 2 * 86_400_000);
  const fourDaysAgo = new Date(Date.now() - 4 * 86_400_000);

  const vipItems = [
    lineFrom(byId, 'BRK-010', 'M', 1),
    lineFrom(byId, 'BRK-003', 'All size', 1),
  ];
  const vipSubtotal = vipItems.reduce((n, i) => n + i.lineTotal, 0);
  const vipDiscount = computeDiscount(vipSubtotal, 'percent', 10);
  const vipTotal = vipSubtotal - vipDiscount;

  const qrisItem = lineFrom(byId, 'BRK-019', 'All size', 1);
  const cardItem = lineFrom(byId, 'BRK-015', 'All size', 1);
  const onlineItem = lineFrom(byId, 'BRK-020', 'All size', 1);
  const voidItem = lineFrom(byId, 'BRK-005', 'XL', 1);
  const transferItem = lineFrom(byId, 'BRK-016', 'All size', 1);
  const bintaroItem = lineFrom(byId, 'BRK-023', 'All size', 1);

  return [
    {
      id: 'BRK-DEMO0001',
      createdAt: todayAtOffsetMs(35 * 60_000).toISOString(),
      channel: 'online',
      status: 'test',
      customer: {
        name: 'Nadia Kusuma',
        phone: '081288990011',
        email: 'nadia.kusuma@example.com',
        address: null,
        city: null,
      },
      shipping: 'ambil',
      payment: 'transfer',
      paymentRef: null,
      note: 'Ambil di Showroom Kepatihan sore ini',
      items: [onlineItem],
      subtotal: onlineItem.lineTotal,
      discount: 0,
      discountReason: null,
      shippingFee: 0,
      total: onlineItem.lineTotal,
      amountTendered: null,
      changeDue: null,
      showroom: null,
      cashierId: null,
      cashierName: null,
      voidedAt: null,
      voidReason: null,
      voidedBy: null,
    },
    {
      id: `POS-${todayYmd}-A101`,
      createdAt: todayAtOffsetMs(65 * 60_000).toISOString(),
      channel: 'pos',
      status: 'paid',
      customer: {name: 'Ibu Larasati', phone: '081234001122', email: null, address: null, city: null},
      shipping: 'ambil',
      payment: 'qris',
      paymentRef: 'QR-904812',
      note: null,
      items: [qrisItem],
      subtotal: qrisItem.lineTotal,
      discount: 0,
      discountReason: null,
      shippingFee: 0,
      total: qrisItem.lineTotal,
      amountTendered: null,
      changeDue: null,
      showroom: 'Solo - Kepatihan',
      cashierId: 'demo-cashier',
      cashierName: 'Sari Kasir',
      voidedAt: null,
      voidReason: null,
      voidedBy: null,
    },
    {
      id: `POS-${todayYmd}-A102`,
      createdAt: todayAtOffsetMs(130 * 60_000).toISOString(),
      channel: 'pos',
      status: 'paid',
      customer: {name: 'Bapak Hendra Wijaya', phone: '081122334455', email: null, address: null, city: null},
      shipping: 'ambil',
      payment: 'cash',
      paymentRef: null,
      note: null,
      items: vipItems,
      subtotal: vipSubtotal,
      discount: vipDiscount,
      discountReason: 'Member VIP',
      shippingFee: 0,
      total: vipTotal,
      amountTendered: 1_800_000,
      changeDue: 1_800_000 - vipTotal,
      showroom: 'Solo - Kepatihan',
      cashierId: 'demo-owner',
      cashierName: 'Riana Kesuma',
      voidedAt: null,
      voidReason: null,
      voidedBy: null,
    },
    {
      id: `POS-${todayYmd}-A103`,
      createdAt: todayAtOffsetMs(195 * 60_000).toISOString(),
      channel: 'pos',
      status: 'paid',
      customer: {name: 'Ibu Ratna Dewi', phone: null, email: null, address: null, city: null},
      shipping: 'ambil',
      payment: 'card',
      paymentRef: 'EDC-44102',
      note: null,
      items: [cardItem],
      subtotal: cardItem.lineTotal,
      discount: 0,
      discountReason: null,
      shippingFee: 0,
      total: cardItem.lineTotal,
      amountTendered: null,
      changeDue: null,
      showroom: 'Jakarta - Plaza Indonesia',
      cashierId: 'demo-owner',
      cashierName: 'Riana Kesuma',
      voidedAt: null,
      voidReason: null,
      voidedBy: null,
    },
    {
      id: `POS-${todayYmd}-A104`,
      createdAt: todayAtOffsetMs(250 * 60_000).toISOString(),
      channel: 'pos',
      status: 'void',
      customer: {name: 'Tamu showroom', phone: null, email: null, address: null, city: null},
      shipping: 'ambil',
      payment: 'cash',
      paymentRef: null,
      note: null,
      items: [voidItem],
      subtotal: voidItem.lineTotal,
      discount: 0,
      discountReason: null,
      shippingFee: 0,
      total: voidItem.lineTotal,
      amountTendered: 800_000,
      changeDue: 25_000,
      showroom: 'Solo - Kepatihan',
      cashierId: 'demo-cashier',
      cashierName: 'Sari Kasir',
      voidedAt: todayAtOffsetMs(240 * 60_000).toISOString(),
      voidReason: 'Pelanggan tukar ukuran',
      voidedBy: 'Sari Kasir',
    },
    {
      id: `POS-${ymdOf(twoDaysAgo)}-B201`,
      createdAt: twoDaysAgo.toISOString(),
      channel: 'pos',
      status: 'paid',
      customer: {name: 'Ibu Marisa', phone: '081344556677', email: null, address: null, city: null},
      shipping: 'ambil',
      payment: 'transfer',
      paymentRef: 'TRF-BCA812',
      note: null,
      items: [transferItem],
      subtotal: transferItem.lineTotal,
      discount: 0,
      discountReason: null,
      shippingFee: 0,
      total: transferItem.lineTotal,
      amountTendered: null,
      changeDue: null,
      showroom: 'Surabaya - Tunjungan Plaza',
      cashierId: 'demo-owner',
      cashierName: 'Riana Kesuma',
      voidedAt: null,
      voidReason: null,
      voidedBy: null,
    },
    {
      id: `POS-${ymdOf(fourDaysAgo)}-B202`,
      createdAt: fourDaysAgo.toISOString(),
      channel: 'pos',
      status: 'paid',
      customer: {name: 'Tamu showroom', phone: null, email: null, address: null, city: null},
      shipping: 'ambil',
      payment: 'cash',
      paymentRef: null,
      note: null,
      items: [bintaroItem],
      subtotal: bintaroItem.lineTotal,
      discount: 0,
      discountReason: null,
      shippingFee: 0,
      total: bintaroItem.lineTotal,
      amountTendered: 1_100_000,
      changeDue: 1_100_000 - bintaroItem.lineTotal,
      showroom: 'Tangerang - Bintaro Jaya',
      cashierId: 'demo-owner',
      cashierName: 'Riana Kesuma',
      voidedAt: null,
      voidReason: null,
      voidedBy: null,
    },
  ];
}

export function createDemoAdjustments(products: Product[]): StockAdjustment[] {
  const byId = new Map(products.map(p => [p.id, p]));
  const kain = byId.get('BRK-015');
  const outer = byId.get('BRK-021');
  const list: StockAdjustment[] = [];
  if (kain) {
    list.push({
      id: 'ADJ-DEMO001',
      createdAt: todayAtOffsetMs(180 * 60_000).toISOString(),
      productId: kain.id,
      productName: kain.name,
      size: 'All size',
      previous: 0,
      quantity: kain.stock['All size'] ?? 1,
      delta: kain.stock['All size'] ?? 1,
      reason: 'Kiriman pengrajin Solo',
      actorId: 'demo-owner',
      actorName: 'Riana Kesuma',
    });
  }
  if (outer) {
    list.push({
      id: 'ADJ-DEMO002',
      createdAt: new Date(Date.now() - 86_400_000).toISOString(),
      productId: outer.id,
      productName: outer.name,
      size: 'M',
      previous: 2,
      quantity: outer.stock.M ?? 1,
      delta: (outer.stock.M ?? 1) - 2,
      reason: 'Transfer showroom Jakarta',
      actorId: 'demo-owner',
      actorName: 'Riana Kesuma',
    });
  }
  return list;
}
