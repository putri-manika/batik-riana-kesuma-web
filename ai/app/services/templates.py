"""Jawaban template (deterministik, dari data). Dipakai saat LLM tidak tersedia/gagal/ditolak guardrail."""
from __future__ import annotations

T = {
    "id": {
        "greeting": "Halo, selamat datang di Batik Riana Kesuma. Saya dapat membantu informasi produk, "
                    "rekomendasi sesuai acara dan budget, cek ukuran, serta pertanyaan seputar perawatan dan pemesanan.",
        "thanks": "Sama-sama. Jika ada yang ingin ditanyakan lagi, saya siap membantu.",
        "out_of_scope": "Mohon maaf, saya hanya dapat membantu pertanyaan seputar produk dan layanan "
                        "Batik Riana Kesuma. Untuk keperluan lain, silakan hubungi admin.",
        "clarify": "Mohon maaf, saya belum yakin maksud pertanyaan Anda. Pilih salah satu topik berikut agar saya dapat membantu.",
        "empty": "Silakan tuliskan pertanyaan Anda.",
        "admin": "Baik, Anda dapat terhubung dengan admin Batik Riana Kesuma melalui tombol Hubungi Admin.",
        "admin_unconfigured": "Baik, permintaan Anda akan diteruskan ke admin. Kontak admin belum dikonfigurasi pada prototype ini.",
        "faq_not_found": "Mohon maaf, informasi tersebut belum tersedia. Silakan hubungi admin untuk bantuan lebih lanjut.",
        "product_not_found": "Mohon maaf, produk yang dimaksud belum dapat saya kenali. Silakan buka halaman produknya "
                             "atau sebutkan nama produknya.",
        "product_unknown_id": "Mohon maaf, produk dengan kode tersebut tidak ditemukan di katalog.",
        "ask_occasion": "Untuk acara apa batik ini akan dikenakan?",
        "ask_budget": "Berapa budget maksimum Anda?",
        "ask_chest": "Boleh sebutkan lingkar dada Anda dalam cm? Contoh: lingkar dada 96 cm.",
        "rec_intro": "Berikut pilihan yang sesuai untuk acara {occasion} dengan budget maksimal {budget}:",
        "rec_empty": "Mohon maaf, belum ada produk tersedia untuk acara {occasion} dengan budget maksimal {budget}.",
        "rec_cheapest": " Harga terendah untuk kriteria tersebut adalah {price}.",
        "line_product": "- {name} ({price})",
        "p_price": "Harga {name} adalah {price}.",
        "p_price_note": " Harga mengacu pada toko Shopee resmi dan dapat berbeda dengan harga di toko.",
        "p_price_note_web": " Harga mengacu pada website resmi Batik Riana Kesuma.",
        "p_price_note_dummy": " Harga tersebut adalah harga contoh karena harga produk ini tidak dicantumkan di website "
                              "resmi. Silakan hubungi admin untuk memastikan harganya.",
        "p_price_variants": "Harga {name} berbeda per {attr}: {items}.",
        "attr_size": "ukuran",
        "attr_variant": "variasi",
        "p_color": "Warna produk ini: {color}.",
        "p_other_colors": " Model serupa dengan warna lain: {items}.",
        "p_no_other_colors": " Belum ada model yang sama dengan warna lain di katalog.",
        "p_material": "Bahan produk ini: {material}.",
        "p_material_missing": "Mohon maaf, informasi bahan untuk produk ini belum tercatat. Silakan hubungi admin untuk memastikan.",
        "p_sizes": "Ukuran yang tercantum: {sizes}.",
        "p_size_listed": "Ukuran {size} tercantum untuk produk ini, dan status stok produk saat ini: {status}. "
                         "Stok per ukuran belum tercatat.",
        "p_size_not_listed": "Ukuran {size} tidak tercantum untuk produk ini. Ukuran yang tersedia: {sizes}.",
        "p_stock": "Status stok produk ini: {status}.",
        "p_care": "Perawatan khusus untuk produk ini belum tercatat. Panduan perawatan umum batik dari Batik Riana Kesuma: {care}",
        "p_preorder_yes": "Produk ini dapat dipesan melalui pre-order. Ketersediaan bahan, warna, dan motif dikonfirmasi dulu "
                          "bersama tim Batik Riana Kesuma.",
        "p_preorder_no": "Pre-order untuk produk ini belum tercatat. Silakan hubungi admin untuk memastikan.",
        "p_summary": "{name}: harga {price}, warna {color}, ukuran {sizes}, status stok {status}.",
        "p_soldout_alt": " Produk ini sedang habis. Berikut alternatif yang tersedia:",
        "p_soldout_noalt": " Produk ini sedang habis dan belum ada alternatif yang sesuai di katalog.",
        "size_assumption": " (Saran ini sudah memperhitungkan kelonggaran {ease} cm dari ukuran tubuh Anda.)",
        "size_alt": " Alternatif yang tersedia:",
        "size_invalid": "Mohon maaf, {error}. Contoh: lingkar dada 96 cm.",
        "qr_occasion": ["Formal (kondangan, lamaran)", "Semi-Formal (kantor)", "Kasual (santai)"],
        "qr_budget": ["Di bawah 1 juta", "Sampai 1,5 juta", "Sampai 2,5 juta", "Sampai 3,5 juta"],
        "qr_default": ["Cari rekomendasi", "Cek ukuran saya", "Cara merawat batik", "Hubungi admin"],
        "qr_admin": ["Hubungi admin"],
        "intent_label": {"tanya_harga": "Info harga", "cek_stok_ukuran": "Cek stok dan ukuran",
                         "detail_bahan_produk": "Detail bahan produk", "rekomendasi_produk": "Cari rekomendasi",
                         "size_helper": "Cek ukuran saya", "faq_perawatan_kebijakan": "Perawatan dan kebijakan",
                         "hubungi_admin": "Hubungi admin", "sapaan": "Sapaan", "out_of_scope": "Lainnya"},
    },
    "en": {
        "greeting": "Hello, welcome to Batik Riana Kesuma. I can help with product information, recommendations "
                    "by occasion and budget, size checks, and questions about care and ordering.",
        "thanks": "You're welcome. Feel free to ask if you need anything else.",
        "out_of_scope": "Sorry, I can only help with questions about Batik Riana Kesuma products and services. "
                        "For anything else, please contact our admin.",
        "clarify": "Sorry, I'm not sure what you mean yet. Please choose one of these topics.",
        "empty": "Please type your question.",
        "admin": "Sure, you can reach the Batik Riana Kesuma admin using the Contact Admin button.",
        "admin_unconfigured": "Sure, your request will be forwarded to the admin. The admin contact is not configured in this prototype.",
        "faq_not_found": "Sorry, that information is not available yet. Please contact the admin for further help.",
        "product_not_found": "Sorry, I couldn't identify the product. Please open the product page or mention its name.",
        "product_unknown_id": "Sorry, no product with that code was found in the catalog.",
        "ask_occasion": "What occasion will you wear the batik for?",
        "ask_budget": "What is your maximum budget?",
        "ask_chest": "Could you tell me your chest circumference in cm? For example: chest 96 cm.",
        "rec_intro": "Here are options for a {occasion} occasion with a maximum budget of {budget}:",
        "rec_empty": "Sorry, there are no available products for a {occasion} occasion within {budget}.",
        "rec_cheapest": " The lowest price for those criteria is {price}.",
        "line_product": "- {name} ({price})",
        "p_price": "The price of {name} is {price}.",
        "p_price_note": " Prices follow the official Shopee store and may differ from in-store prices.",
        "p_price_note_web": " Prices follow the official Batik Riana Kesuma website.",
        "p_price_note_dummy": " This is a sample price because the price of this product is not listed on the "
                              "official website. Please contact the admin to confirm the price.",
        "p_price_variants": "The price of {name} depends on the {attr}: {items}.",
        "attr_size": "size",
        "attr_variant": "variant",
        "p_color": "Colour of this product: {color}.",
        "p_other_colors": " Same model in other colours: {items}.",
        "p_no_other_colors": " There is no other colour of the same model in the catalog yet.",
        "p_material": "Material of this product: {material}.",
        "p_material_missing": "Sorry, the material of this product has not been recorded. Please contact the admin to confirm.",
        "p_sizes": "Listed sizes: {sizes}.",
        "p_size_listed": "Size {size} is listed for this product, and its current stock status is: {status}. "
                         "Stock per size is not recorded.",
        "p_size_not_listed": "Size {size} is not listed for this product. Available sizes: {sizes}.",
        "p_stock": "Stock status of this product: {status}.",
        "p_care": "Product-specific care is not recorded. General batik care from Batik Riana Kesuma: {care}",
        "p_preorder_yes": "This product can be pre-ordered. Fabric, colour and motif availability is confirmed with the "
                          "Batik Riana Kesuma team first.",
        "p_preorder_no": "Pre-order for this product is not recorded. Please contact the admin to confirm.",
        "p_summary": "{name}: price {price}, colour {color}, sizes {sizes}, stock status {status}.",
        "p_soldout_alt": " This product is sold out. Here are available alternatives:",
        "p_soldout_noalt": " This product is sold out and there is no suitable alternative in the catalog.",
        "size_assumption": " (This suggestion already includes {ease} cm of ease over your body measurement.)",
        "size_alt": " Available alternatives:",
        "size_invalid": "Sorry, {error}. Example: chest 96 cm.",
        "qr_occasion": ["Formal (wedding, engagement)", "Semi-Formal (office)", "Casual (daily)"],
        "qr_budget": ["Under 1 juta", "Up to 1,5 juta", "Up to 2,5 juta", "Up to 3,5 juta"],
        "qr_default": ["Find a recommendation", "Check my size", "How to care for batik", "Contact admin"],
        "qr_admin": ["Contact admin"],
        "intent_label": {"tanya_harga": "Price info", "cek_stok_ukuran": "Check stock and size",
                         "detail_bahan_produk": "Material details", "rekomendasi_produk": "Find a recommendation",
                         "size_helper": "Check my size", "faq_perawatan_kebijakan": "Care and policies",
                         "hubungi_admin": "Contact admin", "sapaan": "Greeting", "out_of_scope": "Other"},
    },
}


# label untuk tiap tombol qr_default (urutan sama)
QR_DEFAULT_INTENTS = ["rekomendasi_produk", "size_helper", "faq_perawatan_kebijakan", "hubungi_admin"]


def t(lang: str, key: str, **kw):
    val = T.get(lang, T["id"]).get(key, T["id"][key])
    return val.format(**kw) if isinstance(val, str) and kw else val
