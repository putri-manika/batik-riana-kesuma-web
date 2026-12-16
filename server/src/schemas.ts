import Joi from 'joi';
import {budgets, categories, occasions, sizeOrder, sortKeys} from '../../shared/catalog';
import {POS_PAYMENT_METHODS, SHOWROOMS} from '../../shared/pos';
import {PICKUP_LOCATION_IDS} from '../../shared/showrooms';

// Indonesian messages, so the web app can show them as they are.
const messages = {
  'any.required': '{#label} wajib diisi.',
  'string.empty': '{#label} wajib diisi.',
  'string.base': '{#label} harus berupa teks.',
  'string.min': '{#label} minimal {#limit} karakter.',
  'string.max': '{#label} maksimal {#limit} karakter.',
  'string.email': 'Format email belum benar.',
  'string.pattern.base': '{#label} belum sesuai format.',
  'number.base': '{#label} harus berupa angka.',
  'number.integer': '{#label} harus bilangan bulat.',
  'number.min': '{#label} minimal {#limit}.',
  'number.max': '{#label} maksimal {#limit}.',
  'array.base': '{#label} harus berupa daftar.',
  'array.min': '{#label} minimal berisi {#limit} barang.',
  'array.max': '{#label} maksimal berisi {#limit} barang.',
  'any.only': '{#label} tidak dikenal.',
  'object.unknown': 'Kolom {#label} tidak dikenal.',
  'object.min': 'Pilih minimal satu perubahan.',
  'boolean.base': '{#label} harus true atau false.',
};

export const productQuerySchema = Joi.object({
  q: Joi.string().trim().allow('').max(100).label('Kata kunci'),
  category: Joi.string().valid(...categories).label('Kategori'),
  occasion: Joi.string().valid(...occasions).label('Acara'),
  budget: Joi.string().valid(...budgets.map(b => b.value)).label('Budget'),
  size: Joi.string().valid(...sizeOrder).label('Ukuran'),
  colour: Joi.string().trim().max(30).label('Warna'),
  inStock: Joi.boolean().truthy('1').falsy('0').label('Stok tersedia'),
  sort: Joi.string().valid(...sortKeys).label('Urutan'),
}).messages(messages);

export const idSchema = Joi.string().trim().pattern(/^[A-Za-z0-9_-]{1,80}$/).required().label('ID').messages(messages);
export const orderIdSchema = Joi.string().trim().pattern(/^BRK-[A-Z0-9]{4,16}$/).required().label('Nomor pesanan').messages(messages);
export const posSaleIdSchema = Joi.string().trim().pattern(/^(?:POS-\d{8}-[A-F0-9]{4}|BRK-[A-Z0-9]{4,16})$/).required().label('Nomor transaksi').messages(messages);

const phone = Joi.string().trim()
  .custom(v => v.replace(/[\s-]/g, ''))
  .pattern(/^(\+62|0)8\d{7,11}$/)
  .messages({'string.pattern.base': 'Nomor WhatsApp harus diawali 08 atau +62.'});

const optionalPhone = Joi.string().trim().allow('')
  .custom((v, helpers) => {
    const clean = v.replace(/[\s-]/g, '');
    if (!clean) return '';
    if (!/^(\+62|0)8\d{7,11}$/.test(clean)) return helpers.error('string.pattern.base');
    return clean;
  })
  .messages({'string.pattern.base': 'Nomor WhatsApp harus diawali 08 atau +62.'});

export const orderSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required().label('Nama'),
  phone: phone.required().label('Nomor WhatsApp'),
  email: Joi.string().trim().email({tlds: false}).max(120).allow('').label('Email'),
  shipping: Joi.string().valid('kirim', 'ambil').required().label('Cara pengiriman'),
  address: Joi.when('shipping', {
    is: 'kirim',
    then: Joi.string().trim().min(10).max(300).required(),
    otherwise: Joi.string().trim().max(300).allow(''),
  }).label('Alamat'),
  city: Joi.when('shipping', {
    is: 'kirim',
    then: Joi.string().trim().min(2).max(80).required(),
    otherwise: Joi.string().trim().max(80).allow(''),
  }).label('Kota'),
  payment: Joi.string().valid('transfer', 'cod').required().label('Cara pembayaran'),
  pickupLocation: Joi.string().valid(...PICKUP_LOCATION_IDS).allow('', null).label('Lokasi ambil'),
  note: Joi.string().trim().max(300).allow('').label('Catatan'),
  items: Joi.array().min(1).max(20).required().label('Keranjang').items(Joi.object({
    productId: idSchema.label('ID produk'),
    size: Joi.string().valid(...sizeOrder).required().label('Ukuran'),
    quantity: Joi.number().integer().min(1).max(10).required().label('Jumlah'),
  })),
}).messages(messages);

export const phoneQuerySchema = Joi.object({
  phone: phone.required().label('Nomor WhatsApp'),
}).messages(messages);

export const chatSchema = Joi.object({
  message: Joi.string().trim().min(1).max(500).required().label('Pertanyaan'),
  productId: Joi.string().trim().pattern(/^[A-Za-z0-9-]{1,80}$/).label('ID produk'),
  lang: Joi.string().valid('id', 'en').default('id').label('Bahasa'),
  slots: Joi.object().unknown(true).default({}).label('Slots'),
}).messages(messages);

export const posSaleSchema = Joi.object({
  items: Joi.array().min(1).max(50).required().label('Keranjang').items(Joi.object({
    productId: idSchema.label('ID produk'),
    size: Joi.string().valid(...sizeOrder).required().label('Ukuran'),
    quantity: Joi.number().integer().min(1).max(50).required().label('Jumlah'),
  })),
  payment: Joi.string().valid(...POS_PAYMENT_METHODS).required().label('Cara pembayaran'),
  discountType: Joi.string().valid('none', 'amount', 'percent').default('none').label('Jenis diskon'),
  discountValue: Joi.number().min(0).default(0).label('Nilai diskon').when('discountType', {
    is: 'percent',
    then: Joi.number().max(100),
    otherwise: Joi.number().integer().max(500_000_000),
  }),
  discountReason: Joi.string().trim().max(120).allow('').label('Alasan diskon'),
  amountTendered: Joi.when('payment', {
    is: 'cash',
    then: Joi.number().integer().min(0).max(500_000_000).required(),
    otherwise: Joi.number().integer().min(0).allow(null),
  }).label('Uang diterima'),
  paymentRef: Joi.string().trim().max(80).allow('').label('Nomor referensi'),
  customerName: Joi.string().trim().max(100).allow('').label('Nama pelanggan'),
  customerPhone: optionalPhone.label('Nomor WhatsApp'),
  showroom: Joi.string().valid(...SHOWROOMS).required().label('Showroom'),
  note: Joi.string().trim().max(300).allow('').label('Catatan'),
}).messages(messages);

export const posSalesQuerySchema = Joi.object({
  channel: Joi.string().valid('all', 'pos', 'online').default('all').label('Kanal'),
  status: Joi.string().valid('all', 'paid', 'test', 'void').default('all').label('Status'),
  showroom: Joi.string().valid('all', ...SHOWROOMS).default('all').label('Showroom'),
  q: Joi.string().trim().allow('').max(100).label('Kata kunci'),
  range: Joi.string().valid('today', '7d', '30d', 'all').default('all').label('Rentang'),
  limit: Joi.number().integer().min(1).max(200).default(100).label('Batas'),
}).messages(messages);

export const posVoidSchema = Joi.object({
  reason: Joi.string().trim().min(3).max(200).required().label('Alasan pembatalan'),
}).messages(messages);

export const posCompleteSchema = Joi.object({
  paymentRef: Joi.string().trim().max(80).allow('').default('').label('Nomor referensi'),
}).messages(messages);

export const stockAdjustSchema = Joi.object({
  size: Joi.string().valid(...sizeOrder).required().label('Ukuran'),
  quantity: Joi.number().integer().min(0).max(999).required().label('Jumlah stok'),
  reason: Joi.string().trim().min(2).max(120).required().label('Alasan perubahan'),
}).messages(messages);

export const posSummaryQuerySchema = Joi.object({
  range: Joi.string().valid('today', '7d', '30d', 'all').default('today').label('Rentang'),
  showroom: Joi.string().valid('all', ...SHOWROOMS).default('all').label('Showroom'),
}).messages(messages);

export const bootstrapOwnerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(80).required().label('Nama'),
  email: Joi.string().trim().email({tlds: false}).max(120).required().label('Email'),
  password: Joi.string().min(8).max(100).required().label('Kata sandi'),
  showroom: Joi.string().valid(...SHOWROOMS).default(SHOWROOMS[0]).label('Showroom'),
}).messages(messages);

export const createStaffSchema = Joi.object({
  name: Joi.string().trim().min(2).max(80).required().label('Nama'),
  email: Joi.string().trim().email({tlds: false}).max(120).required().label('Email'),
  password: Joi.string().min(8).max(100).required().label('Kata sandi'),
  role: Joi.string().valid('owner', 'cashier').default('cashier').label('Peran'),
  showroom: Joi.string().valid(...SHOWROOMS).default(SHOWROOMS[0]).label('Showroom'),
}).messages(messages);

export const updateStaffSchema = Joi.object({
  role: Joi.string().valid('owner', 'cashier').label('Peran'),
  showroom: Joi.string().valid(...SHOWROOMS).label('Showroom'),
}).min(1).messages(messages);

export function validationDetails(error: Joi.ValidationError) {
  return error.details.map(d => ({field: d.path.join('.'), message: d.message.replace(/"/g, '')}));
}
