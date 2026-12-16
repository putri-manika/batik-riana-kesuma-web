"""Pipeline chat: validasi -> intent -> routing -> retrieval data -> (LLM) -> guardrail -> output.

Prinsip:
- Jawaban SELALU disusun dulu secara deterministik dari data (draf template).
- LLM (bila dikonfigurasi) hanya merapikan bahasa draf; hasilnya ditolak bila memuat angka/ukuran
  di luar fakta atau janji/klaim terlarang. Saat ditolak/gagal, draf template yang dikirim.
- State dialog dibawa klien lewat field `slots` (termasuk `awaiting`), server tetap stateless.
"""
from __future__ import annotations

import logging
import re
from urllib.parse import quote
from dataclasses import dataclass, field

from app.services.alternatives import AlternativeService
from app.services.faq_service import FaqService, policy_faq, uncovered_topic
from app.services.intent_service import ROUTE, IntentService, is_budget_request, rule_intent
from app.services.llm_client import LLMClient, LLMError
from app.services.product_service import (ProductService, card, display_name, format_rupiah, price_label,
                                          price_note_key, variant_items)
from app.services.recommender import Recommender, extract_motifs
from app.services.size_helper import SizeHelper, SizeInputError
from app.services.templates import QR_DEFAULT_INTENTS, T, t
from app.utils.extract import extract_bare_cm, extract_product_id, extract_size_label, extract_slots
from app.utils.guardrails import EventLog, strip_opening_greeting, validate_reply
from app.utils.text import normalize

log = logging.getLogger(__name__)

MAX_LLM_REPLY_CHARS = 800
SLOT_KEYS = {"occasion", "budget_max", "category", "colors", "motifs", "size", "chest_cm", "hip_cm", "awaiting"}
AWAITING_INTENT = {"occasion": "rekomendasi_produk", "budget_max": "rekomendasi_produk", "chest_cm": "size_helper"}
# label info produk yang lebih rinci dipakai sebagai petunjuk atribut bila teks tidak menyebutnya
HINT_ATTR = {"tanya_harga": "price", "detail_bahan_produk": "material", "cek_stok_ukuran": "stock"}
FAQ_NEAR_EXACT = 0.9
_EXPLICIT_PRICE = ["harga", "price", "mahal", "murah", "tarif", "biaya", "how much"]


@dataclass
class Draft:
    reply: str
    facts: dict = field(default_factory=dict)
    products: list[dict] = field(default_factory=list)
    quick_replies: list[str] = field(default_factory=list)
    handoff: dict | None = None
    use_llm: bool = False


def _has(t_norm: str, words: list[str]) -> bool:
    return any(re.search(rf"(?<![a-z]){re.escape(w)}(?:nya)?(?![a-z])", t_norm) for w in words)


# kata kunci atribut produk (pada teks yang sudah dinormalisasi)
ATTR_WORDS = {
    "other_colors": ["warna lain", "warna apa saja", "pilihan warna", "other color", "other colors", "other colour"],
    "price": ["harga", "harganya", "berapa", "price", "how much", "mahal"],
    "color": ["warna", "color", "colour"],
    "material": ["bahan", "bahannya", "material", "kain apa"],
    "size": ["ukuran", "ukurannya", "size", "sizes", "dimensi", "panjang", "lebar"],
    "stock": ["stok", "stoknya", "tersedia", "masih ada", "habis", "sold", "stock", "available"],
    "care": ["cuci", "mencuci", "nyuci", "dicuci", "rawat", "merawat", "dirawat", "perawatan", "care", "wash"],
    "preorder": ["pre order", "pre-order", "preorder", "po"],
}


class ChatPipeline:
    def __init__(self, intents: IntentService, products: ProductService, faq: FaqService,
                 sizes: SizeHelper, alternatives: AlternativeService, recommender: Recommender,
                 llm: LLMClient, events: EventLog, admin_whatsapp: str = "", max_text_len: int = 500):
        self.intents = intents
        self.products = products
        self.faq = faq
        self.sizes = sizes
        self.alternatives = alternatives
        self.recommender = recommender
        self.llm = llm
        self.events = events
        self.admin_whatsapp = re.sub(r"\D", "", admin_whatsapp or "")
        self.max_text_len = max_text_len
        # teks tombol quick reply -> label (klik tombol tidak perlu ditebak model)
        self._qr_intent: dict[str, str] = {}
        for lang_t in T.values():
            for label, txt in lang_t["intent_label"].items():
                self._qr_intent[normalize(txt)] = label
            for txt, label in zip(lang_t["qr_default"], QR_DEFAULT_INTENTS):
                self._qr_intent[normalize(txt)] = label

    # ------------------------------------------------------------------ entry
    def handle(self, text: str, product_id: str | None = None, slots: dict | None = None,
               lang: str = "id") -> dict:
        lang = "en" if (lang or "").lower().startswith("en") else "id"
        slots = {k: v for k, v in (slots or {}).items() if k in SLOT_KEYS and v not in (None, "", [])}
        try:
            return self._handle(text or "", product_id, slots, lang)
        except Exception as e:  # jaring pengaman terakhir: jangan tampilkan error mentah
            log.exception("pipeline error")
            self.events.write("pipeline_error", error=f"{type(e).__name__}: {e}")
            return self._response(Draft(t(lang, "faq_not_found"), quick_replies=t(lang, "qr_admin")),
                                  intent=None, confidence=None, intent_source=None, slots=slots,
                                  source="template", fallback_reason="internal_error", product_id=product_id)

    def _handle(self, text: str, product_id: str | None, slots: dict, lang: str) -> dict:
        text = text.strip()
        if not text:
            return self._response(Draft(t(lang, "empty"), quick_replies=t(lang, "qr_default")), None, None, None,
                                  slots, "template", "empty_input", product_id)
        if len(text) > self.max_text_len:
            msg = ("Pesan terlalu panjang. Mohon ringkas pertanyaan Anda (maksimal "
                   f"{self.max_text_len} karakter)." if lang == "id" else
                   f"Your message is too long. Please keep it under {self.max_text_len} characters.")
            return self._response(Draft(msg), None, None, None, slots, "template", "input_too_long", product_id)

        # slot baru dari pesan ini menimpa slot lama
        found = extract_slots(text)
        found.pop("product_id", None)
        motifs = extract_motifs(text)
        if motifs:
            found["motifs"] = motifs
        awaiting = slots.pop("awaiting", None)
        if awaiting == "chest_cm" and "chest_cm" not in found and (cm := extract_bare_cm(text)) is not None:
            found["chest_cm"] = cm
        merged = {**slots, **found}

        # Lanjutan dialog: bila sistem sedang menunggu slot tertentu dan pesan ini mengisinya
        if awaiting in AWAITING_INTENT and awaiting in found:
            intent, conf, source = AWAITING_INTENT[awaiting], None, "dialog_state"
        elif normalize(text) in self._qr_intent:
            intent, conf, source = self._qr_intent[normalize(text)], None, "quick_reply"
        elif (topic := uncovered_topic(text)) and rule_intent(text) != "hubungi_admin":
            # TODO-UPDATE-COMMENT: ongkir dan pembayaran kini dijawab FAQ-026/FAQ-028; contoh topik yang tersisa: diskon, kurir, jam buka
            # ---
            # Topik yang belum ada di FAQ (ongkir, pembayaran, diskon, ...): jangan biarkan pencarian FAQ
            # mengembalikan FAQ lain yang kebetulan mirip. Permintaan eksplisit ke admin tetap didahulukan.
            self.events.write("faq_topic_uncovered", text=text, topic=topic)
            return self._response(Draft(t(lang, "faq_not_found"), quick_replies=t(lang, "qr_admin")),
                                  "faq_perawatan_kebijakan", None, "rule", merged, "template",
                                  "topic_not_in_faq", product_id)
        elif policy_faq(text) and rule_intent(text) != "hubungi_admin":
            intent, conf, source = "faq_perawatan_kebijakan", None, "rule"
        else:
            res = self.intents.predict(text, has_product_context=bool(product_id))
            intent, conf, source = res.intent, res.confidence, res.source
            if "budget_max" in found and res.source != "rule" and not extract_product_id(text) and (
                    not self.intents.is_confident(res) or intent == "out_of_scope"
                    or (intent == "tanya_harga" and not product_id)) and is_budget_request(text):
                intent, conf, source = "rekomendasi_produk", None, "rule"
            elif res.source == "model" and (intent == "out_of_scope" or not self.intents.is_confident(res)) \
                    and (hits := self.faq.search(text)) and hits[0].score >= FAQ_NEAR_EXACT:
                intent, conf, source = "faq_perawatan_kebijakan", None, "rule"
            elif not self.intents.is_confident(res):
                labels = t(lang, "intent_label")
                qr = [labels[x["intent"]] for x in res.top if x["intent"] != "out_of_scope"][:3]
                return self._response(Draft(t(lang, "clarify"), quick_replies=qr or t(lang, "qr_default")),
                                      intent, conf, source, merged, "template", "low_confidence", product_id)

        tn = normalize(text)
        if product_id and ROUTE[intent] == "faq" and _has(tn, ATTR_WORDS["material"]) and _has(tn, ATTR_WORDS["care"]):
            intent = "detail_bahan_produk"
        route = ROUTE[intent]
        if route == "info":
            draft, out_slots, ctx_pid = self._info_produk(text, product_id, merged, lang, hint=intent)
        else:
            handler = {"recommend": self._rekomendasi, "size": self._ukuran, "faq": self._faq,
                       "admin": self._admin, "greeting": self._sapaan, "out_of_scope": self._luar_konteks}[route]
            draft, out_slots, ctx_pid = handler(text, product_id, merged, lang)
        reply, src, reason = self._finalize(draft, text, lang, intent)
        draft.reply = reply
        return self._response(draft, intent, conf, source, out_slots, src, reason, ctx_pid)

    # ------------------------------------------------------------------ handlers
    def _info_produk(self, text, product_id, slots, lang, hint: str | None = None):
        product, how = self.products.resolve(text, product_id)
        if not product:
            key = "product_unknown_id" if how == "unknown_id" else "product_not_found"
            return Draft(t(lang, key), quick_replies=t(lang, "qr_default")), slots, product_id

        tn = normalize(text)
        attrs = [a for a, words in ATTR_WORDS.items() if _has(tn, words)]
        if "other_colors" in attrs and "color" in attrs:
            attrs.remove("color")
        size_label = extract_size_label(text)
        if size_label and "size" not in attrs:
            attrs.append("size")
        if size_label and product["size_mode"] in {"standard_range", "single"} and "stock" in attrs:
            attrs.remove("stock")  # jawaban ukuran spesifik sudah memuat status stok
        if "price" in attrs and len(attrs) > 1 and not _has(tn, ["harga", "harganya", "price", "mahal"]):
            attrs.remove("price")  # "berapa" milik atribut lain (mis. "ukuran berapa")
        if hint in {"detail_bahan_produk", "cek_stok_ukuran"} and "price" in attrs and not _has(tn, _EXPLICIT_PRICE):
            attrs.remove("price")  # "berapa" pada pertanyaan bahan/stok bukan pertanyaan harga
        if not attrs and hint in HINT_ATTR:
            attrs = [HINT_ATTR[hint]]

        name, price = display_name(product), price_label(product, lang)
        sizes_txt = ", ".join(product["sizes_available"])
        parts: list[str] = []
        products_out = [card(product)]
        for a in attrs or ["summary"]:
            if a == "price":
                if product["variants"]:
                    attr = "attr_size" if product["variants"][0]["attribute"] == "Size" else "attr_variant"
                    head = t(lang, "p_price_variants", name=name, attr=t(lang, attr), items=variant_items(product))
                else:
                    head = t(lang, "p_price", name=name, price=format_rupiah(product["price_idr"]))
                parts.append(head + t(lang, price_note_key(product)))
            elif a == "color":
                parts.append(t(lang, "p_color", color=product["color_detail"]))
            elif a == "other_colors":
                others = [p for p in self.products.same_model_other_colors(product) if p["stock"] > 0]
                if others:
                    items = "; ".join(f"{display_name(p)} ({p['color_detail']})" for p in others[:3])
                    parts.append(t(lang, "p_color", color=product["color_detail"]) +
                                 t(lang, "p_other_colors", items=items))
                    products_out += [card(p, "Model sama, warna berbeda") for p in others[:3]]
                else:
                    parts.append(t(lang, "p_color", color=product["color_detail"]) + t(lang, "p_no_other_colors"))
            elif a == "material":
                parts.append(t(lang, "p_material", material=product["material"]) if product["material"]
                             else t(lang, "p_material_missing"))
            elif a == "size":
                if size_label and product["size_mode"] in {"standard_range", "single"}:
                    key = "p_size_listed" if size_label in product["sizes_available"] else "p_size_not_listed"
                    parts.append(t(lang, key, size=size_label, sizes=sizes_txt, status=product["stock_status"]))
                else:
                    parts.append(t(lang, "p_sizes", sizes=f"{sizes_txt} ({product['size_detail']})"))
            elif a == "stock":
                parts.append(t(lang, "p_stock", status=product["stock_status"]))
            elif a == "care":
                parts.append(t(lang, "p_care", care=" ".join(self.products.general_care())))
            elif a == "preorder":
                parts.append(t(lang, "p_preorder_yes" if product["is_preorder_available"] else "p_preorder_no"))
            else:
                parts.append(t(lang, "p_summary", name=name, price=price, color=product["color_detail"],
                               sizes=sizes_txt, status=product["stock_status"]))

        facts = {"produk": self.products.facts(product)}
        reply = " ".join(parts)
        if product["stock"] <= 0:
            alt = self.alternatives.find(product["product_id"], size_label or slots.get("size"))
            if alt["found"]:
                reply += t(lang, "p_soldout_alt") + " " + "; ".join(
                    f"{a['name'].split('|')[0].strip()} ({price_label(a, lang)})" for a in alt["alternatives"])
                products_out += alt["alternatives"]
            else:
                reply += t(lang, "p_soldout_noalt")
            facts["alternatif"] = alt["alternatives"]
        return (Draft(reply, facts, products_out, use_llm=True), slots, product["product_id"])

    def _ukuran(self, text, product_id, slots, lang):
        product, _ = self.products.resolve(text, product_id)
        pid = product["product_id"] if product else None
        chest = slots.get("chest_cm")
        if product and not product["chart_ref"] and not chest:  # All Size, kain, selendang
            msg = t(lang, "p_sizes", sizes=f"{', '.join(product['sizes_available'])} ({product['size_detail']})")
            return Draft(msg, {"produk": self.products.facts(product)}, [card(product)], use_llm=True), slots, pid
        if not chest:
            reply = t(lang, "ask_chest")
            if product:
                reply = t(lang, "p_sizes", sizes=", ".join(product["sizes_available"])) + " " + reply
            return (Draft(reply, products=[card(product)] if product else []),
                    {**slots, "awaiting": "chest_cm"}, pid)

        gender = "Laki-laki" if slots.get("category") == "Kemeja Pria" else None
        try:
            r = self.sizes.recommend(chest, slots.get("hip_cm"), pid, gender)
        except SizeInputError as e:
            bad = {k: v for k, v in slots.items() if k not in {"chest_cm", "hip_cm"}}
            return Draft(t(lang, "size_invalid", error=str(e).lower())), {**bad, "awaiting": "chest_cm"}, pid

        reply = r["message"]
        if r.get("supported"):
            reply += t(lang, "size_assumption", ease=f"{self.sizes.ease_chest:g}")
        if r.get("notes"):
            reply += " " + " ".join(r["notes"])
        products_out = [card(product)] if product else []
        facts = {"hasil_size_helper": r}
        if product:
            facts["produk"] = self.products.facts(product)
        if product and r.get("supported") and r.get("available") is False:
            alt = self.alternatives.find(product["product_id"], r.get("recommended_size"))
            if alt["found"]:
                reply += t(lang, "size_alt") + " " + "; ".join(
                    f"{a['name'].split('|')[0].strip()} ({price_label(a, lang)})" for a in alt["alternatives"])
                products_out += alt["alternatives"]
            facts["alternatif"] = alt["alternatives"]
        out = dict(slots)
        if r.get("recommended_size"):
            out["size"] = r["recommended_size"]
        return Draft(reply, facts, products_out, use_llm=True), out, pid

    def _rekomendasi(self, text, product_id, slots, lang):
        r = self.recommender.recommend(slots)
        if r["status"] == "need_slot":
            missing = r["missing"]
            ask = "ask_occasion" if missing == "occasion" else "ask_budget"
            qr = t(lang, "qr_occasion") if missing == "occasion" else t(lang, "qr_budget")
            return Draft(t(lang, ask), quick_replies=qr), {**slots, "awaiting": missing}, product_id

        budget = format_rupiah(slots["budget_max"])
        if r["status"] == "empty":
            reply = t(lang, "rec_empty", occasion=slots["occasion"], budget=budget)
            if r["cheapest_matching_price"]:
                reply += t(lang, "rec_cheapest", price=format_rupiah(r["cheapest_matching_price"]))
            facts = {"kriteria": slots, "hasil": r}
            return Draft(reply, facts, quick_replies=t(lang, "qr_budget"), use_llm=True), \
                {**slots, "awaiting": "budget_max"}, product_id
        lines = [t(lang, "rec_intro", occasion=slots["occasion"], budget=budget)]
        lines += [t(lang, "line_product", name=p["name"].split("|")[0].strip(), price=price_label(p, lang))
                  for p in r["products"]]
        facts = {"kriteria": slots, "produk_terpilih_sistem": r["products"]}
        return Draft("\n".join(lines), facts, r["products"], use_llm=True), slots, product_id

    def _faq(self, text, product_id, slots, lang):
        hits = self.faq.search(text)
        pinned = self.faq.pinned(fid) if (fid := policy_faq(text)) else None
        if pinned:
            hits = [pinned] + [h for h in hits if h.faq_id != pinned.faq_id]
        if not self.faq.answerable(hits):
            self.events.write("faq_not_found", text=text, top=[(h.faq_id, h.score) for h in hits])
            return Draft(t(lang, "faq_not_found"), quick_replies=t(lang, "qr_admin")), slots, product_id
        top = hits[0]
        facts = {"faq": [{"faq_id": h.faq_id, "pertanyaan": h.question, "jawaban": h.answer, "skor": h.score}
                         for h in hits if h.score >= self.faq.threshold]}
        return Draft(top.answer, facts, use_llm=True), slots, product_id

    def _admin(self, text, product_id, slots, lang):
        num = self.admin_whatsapp
        product, how = self.products.resolve(text, product_id)
        about = f" soal {display_name(product)}" if product and how in ("id_in_text", "context") else ""
        message = f"Halo admin Batik Riana Kesuma, saya butuh bantuan{about}: {text.strip()[:300]}"
        handoff = {"requested": True, "channel": "whatsapp", "contact": num or None,
                   "url": f"https://wa.me/{num}?text={quote(message)}" if num else None,
                   "text": message, "is_test_number": bool(num), "product_id": product_id}
        return Draft(t(lang, "admin" if num else "admin_unconfigured"), handoff=handoff), slots, product_id

    def _sapaan(self, text, product_id, slots, lang):
        tn = normalize(text)
        key = "thanks" if _has(tn, ["terima kasih", "thanks", "thank you"]) else "greeting"
        return Draft(t(lang, key), quick_replies=t(lang, "qr_default")), slots, product_id

    def _luar_konteks(self, text, product_id, slots, lang):
        return Draft(t(lang, "out_of_scope"), quick_replies=t(lang, "qr_default")), slots, product_id

    # ------------------------------------------------------------------ LLM + guardrail
    def _finalize(self, draft: Draft, user_text: str, lang: str, intent: str) -> tuple[str, str, str | None]:
        if not draft.use_llm:
            return draft.reply, "template", None
        if not self.llm.enabled:
            return draft.reply, "template", "llm_not_configured"
        try:
            out = strip_opening_greeting(self.llm.generate(user_text, draft.facts, draft.reply, lang).text)
        except LLMError as e:
            self.events.write("llm_error", kind=e.kind, intent=intent, detail=str(e)[:200])
            return draft.reply, "template", f"llm_{e.kind}"
        except Exception as e:  # kegagalan tak terduga klien LLM
            self.events.write("llm_error", kind="unexpected", intent=intent, detail=f"{type(e).__name__}")
            return draft.reply, "template", "llm_unavailable"

        ok, bad = validate_reply(out, {"facts": draft.facts, "draft": draft.reply}, user_text)
        if len(out) > MAX_LLM_REPLY_CHARS:
            ok, bad = False, bad + ["terlalu_panjang"]
        if not ok:
            self.events.write("guardrail_reject", intent=intent, violations=bad, llm_reply=out[:500])
            return draft.reply, "template", "guardrail_rejected"
        return out, "llm", None

    @staticmethod
    def _response(draft: Draft, intent, confidence, intent_source, slots, source, fallback_reason, product_id):
        return {
            "reply": draft.reply,
            "intent": intent,
            "confidence": confidence,
            "intent_source": intent_source,
            "products": draft.products,
            "quick_replies": draft.quick_replies,
            "slots": slots,
            "handoff": draft.handoff,
            "source": source,
            "fallback_reason": fallback_reason,
            "product_id": product_id,
        }
