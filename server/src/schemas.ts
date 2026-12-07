import Joi from 'joi';
import {budgets, categories, occasions, sizeOrder, sortKeys, techniques} from '../../shared/catalog';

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
  'boolean.base': '{#label} harus true atau false.',
};

export const productQuerySchema = Joi.object({
  q: Joi.string().trim().allow('').max(100).label('Kata kunci'),
  category: Joi.string().valid(...categories).label('Kategori'),
  occasion: Joi.string().valid(...occasions).label('Acara'),
  budget: Joi.string().valid(...budgets.map(b => b.value)).label('Budget'),
  size: Joi.string().valid(...sizeOrder).label('Ukuran'),
  colour: Joi.string().trim().max(30).label('Warna'),
  technique: Joi.string().valid(...techniques).label('Teknik'),
  inStock: Joi.boolean().truthy('1').falsy('0').label('Stok tersedia'),
  sort: Joi.string().valid(...sortKeys).label('Urutan'),
}).messages(messages);

export const idSchema = Joi.string().trim().pattern(/^[a-z0-9-]{1,80}$/).required().label('ID').messages(messages);
export const orderIdSchema = Joi.string().trim().pattern(/^BRK-[A-Z0-9]{4,16}$/).required().label('Nomor pesanan').messages(messages);

const phone = Joi.string().trim()
  .custom(v => v.replace(/[\s-]/g, ''))
  .pattern(/^(\+62|0)8\d{7,11}$/)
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
  note: Joi.string().trim().max(300).allow('').label('Catatan'),
  items: Joi.array().min(1).max(20).required().label('Keranjang').items(Joi.object({
    productId: idSchema.label('ID produk'),
    size: Joi.string().valid(...sizeOrder).required().label('Ukuran'),
    quantity: Joi.number().integer().min(1).max(10).required().label('Jumlah'),
  })),
}).messages(messages);

export const chatSchema = Joi.object({
  message: Joi.string().trim().min(1).max(500).required().label('Pertanyaan'),
  productId: Joi.string().trim().pattern(/^[a-z0-9-]{1,80}$/).label('ID produk'),
  lang: Joi.string().valid('id', 'en').default('id').label('Bahasa'),
}).messages(messages);

export function validationDetails(error: Joi.ValidationError) {
  return error.details.map(d => ({field: d.path.join('.'), message: d.message.replace(/"/g, '')}));
}
