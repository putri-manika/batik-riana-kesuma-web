from pathlib import Path
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
import streamlit as st

# ==============================================================================
# PAGE CONFIG & THEME COLORS (Batik Riana Kesuma Palette)
# ==============================================================================
st.set_page_config(
    page_title="Batik Riana Kesuma — Data Science Dashboard (A26-CS290)",
    page_icon="🧵",
    layout="wide",
    initial_sidebar_state="expanded",
)

BATIK_PRIMARY = "#6B3F26"  # Cokelat Sogan
BATIK_ACCENT = "#1F3A5F"   # Biru Indigo
BATIK_GOLD = "#C49A45"     # Emas Prada
BATIK_TEAL = "#2C6E63"     # Hijau Tersedia
BATIK_CORAL = "#A94442"    # Merah Marun / Habis
BATIK_MUTED = "#8D99AE"    # Abu Netral

PRICE_LABELS = [
    "< Rp1 Juta",
    "Rp1 – 1,49 Juta",
    "Rp1,5 – 2,49 Juta",
    "≥ Rp2,5 Juta",
]
OCCASION_ORDER = ["Formal", "Semi-Formal", "Kasual"]


# ==============================================================================
# DATA LOADING HELPERS
# ==============================================================================
def find_data_file(filename: str) -> Path | None:
    """Resolve data file path cleanly across local runs and Streamlit Cloud."""
    app_dir = Path(__file__).resolve().parent
    candidates = [
        app_dir.parent / "data" / "processed" / filename,
        app_dir / "data" / "processed" / filename,
        app_dir / filename,
        Path("data/processed") / filename,
        Path("../data/processed") / filename,
        Path(filename),
    ]
    for path in candidates:
        if path.exists():
            return path
    return None


def parse_bool_series(series: pd.Series) -> pd.Series:
    return (
        series.astype(str)
        .str.strip()
        .str.upper()
        .map({"TRUE": True, "FALSE": False, "1": True, "0": False})
        .fillna(False)
    )


def format_idr(value: float | int) -> str:
    return f"Rp{int(round(value)):,}".replace(",", ".")


@st.cache_data
def load_catalog() -> pd.DataFrame:
    path = find_data_file("catalog_clean_v3.csv")
    if path is None:
        st.error(
            "File `catalog_clean_v3.csv` tidak ditemukan. Pastikan berada di `data/processed/catalog_clean_v3.csv`."
        )
        st.stop()

    df = pd.read_csv(path)
    for col in [
        "is_price_dummy",
        "is_stock_dummy",
        "is_preorder_available",
        "is_set",
        "has_variants",
    ]:
        if col in df.columns:
            df[col] = parse_bool_series(df[col])

    df["price_idr"] = pd.to_numeric(df["price_idr"], errors="coerce")
    df["price_juta"] = df["price_idr"] / 1_000_000.0
    df["stock"] = pd.to_numeric(df["stock"], errors="coerce").fillna(0).astype(int)
    df["source_label"] = df["data_source"].map(
        {
            "shopee_resmi_publik": "Shopee Resmi",
            "website_resmi_publik": "Website Resmi",
        }
    ).fillna(df["data_source"])

    bins = [0, 999_999, 1_499_999, 2_499_999, float("inf")]
    df["price_tier"] = pd.cut(df["price_idr"], bins=bins, labels=PRICE_LABELS)
    return df


@st.cache_data
def load_size_chart() -> pd.DataFrame | None:
    path = find_data_file("size_chart.csv")
    if path is None:
        return None
    sc = pd.read_csv(path)
    if "chest_cm" in sc.columns:
        sc["chest_cm"] = pd.to_numeric(sc["chest_cm"], errors="coerce")
    if "size_order" in sc.columns:
        sc["size_order"] = pd.to_numeric(sc["size_order"], errors="coerce")
    return sc


def recommend_similar(
    product_id: str, catalog_df: pd.DataFrame, top_k: int = 3
) -> pd.DataFrame:
    """Deterministic Top-K in-stock similar product recommender (BQ5)."""
    target_rows = catalog_df[catalog_df["product_id"] == product_id]
    if target_rows.empty:
        return pd.DataFrame()
    target = target_rows.iloc[0]
    t_colors = {
        c.strip() for c in str(target["colors_standardized"]).split("|") if c.strip()
    }

    candidates = catalog_df[
        (catalog_df["stock"] > 0) & (catalog_df["product_id"] != product_id)
    ].copy()
    if candidates.empty:
        return pd.DataFrame()

    def score_row(row: pd.Series) -> tuple[int, str]:
        score = 0
        reasons = []
        if row["category"] == target["category"]:
            score += 4
            reasons.append("Kategori sama")
        if row["occasion"] == target["occasion"]:
            score += 2
            reasons.append("Occasion sama")
        r_colors = {
            c.strip() for c in str(row["colors_standardized"]).split("|") if c.strip()
        }
        overlap = t_colors.intersection(r_colors)
        if overlap:
            score += 2
            reasons.append(f"Warna cocok ({', '.join(sorted(overlap))})")
        if (
            pd.notna(target["material"])
            and str(target["material"]).strip() != ""
            and pd.notna(row["material"])
            and str(row["material"]).strip() != ""
            and row["material"] == target["material"]
        ):
            score += 1
            reasons.append(f"Bahan sama ({row['material']})")
        if row["is_set"] == target["is_set"]:
            score += 1
            reasons.append("Tipe set sama")
        return score, " · ".join(reasons)

    scored = candidates.apply(score_row, axis=1)
    candidates["sim_score"] = [s[0] for s in scored]
    candidates["match_reasons"] = [s[1] for s in scored]
    candidates["price_diff"] = (candidates["price_idr"] - target["price_idr"]).abs()
    return candidates.sort_values(
        ["sim_score", "price_diff", "product_id"], ascending=[False, True, True]
    ).head(top_k)


# ==============================================================================
# LOAD DATA & HEADER
# ==============================================================================
df_all = load_catalog()
size_chart_df = load_size_chart()

st.title("Batik Riana Kesuma — Dasbor Analisis Katalog & Produk Serupa")
st.caption(
    "Capstone Project **A26-CS290** (Asah 2026 led by Dicoding supported by GoTo) · "
    "Data Science Specialist (Ahmad Dhani Alfawwas & Chaesar Giveson) · "
    "Dataset: `catalog_clean_v3.csv` (100 produk, 34 kolom) & `size_chart.csv`"
)

# ==============================================================================
# SIDEBAR FILTERS
# ==============================================================================
st.sidebar.header("Filter Katalog Interaktif")

all_sources = sorted(df_all["source_label"].dropna().unique().tolist())
sel_sources = st.sidebar.multiselect(
    "Sumber Data", options=all_sources, default=all_sources
)

all_categories = sorted(df_all["category"].dropna().unique().tolist())
sel_categories = st.sidebar.multiselect(
    "Kategori Produk", options=all_categories, default=all_categories
)

available_occasions = [
    o for o in OCCASION_ORDER if o in df_all["occasion"].dropna().unique()
]
sel_occasions = st.sidebar.multiselect(
    "Occasion", options=available_occasions, default=available_occasions
)

sel_stock = st.sidebar.radio(
    "Status Stok (Simulasi)", options=["Semua", "Tersedia", "Habis"], index=0
)

min_p = int(df_all["price_idr"].min())
max_p = int(df_all["price_idr"].max())
price_range = st.sidebar.slider(
    "Rentang Harga (Rp)",
    min_value=min_p,
    max_value=max_p,
    value=(min_p, max_p),
    step=50_000,
    format="Rp%d",
)

only_set = st.sidebar.checkbox("Hanya produk One Set (is_set)", value=False)
include_dummy_price = st.sidebar.checkbox(
    "Sertakan produk harga dummy (is_price_dummy)", value=True
)

st.sidebar.divider()
st.sidebar.info(
    "**Catatan Data:** Stok (70/30) bersifat simulasi prototype (`is_stock_dummy=True`). "
    "22 harga Website merupakan estimasi dummy berlabel (`is_price_dummy=True`)."
)

# Apply filters
mask = (
    df_all["source_label"].isin(sel_sources)
    & df_all["category"].isin(sel_categories)
    & df_all["occasion"].isin(sel_occasions)
    & df_all["price_idr"].between(price_range[0], price_range[1])
)
if sel_stock == "Tersedia":
    mask &= df_all["stock"] > 0
elif sel_stock == "Habis":
    mask &= df_all["stock"] == 0
if only_set:
    mask &= df_all["is_set"]
if not include_dummy_price:
    mask &= ~df_all["is_price_dummy"]

df = df_all[mask].copy()

if df.empty:
    st.warning(
        "Tidak ada produk yang cocok dengan kombinasi filter saat ini. "
        "Silakan longgarkan filter di sidebar."
    )
    st.stop()

# ==============================================================================
# TABS
# ==============================================================================
tab1, tab2, tab3, tab4, tab5 = st.tabs(
    [
        "Ringkasan & Stok (BQ3)",
        "Analisis Harga (BQ2)",
        "Kualitas Data & Size Helper (BQ1 & BQ4)",
        "Demo Produk Serupa (BQ5)",
        "Eksplorasi Data & Rekomendasi",
    ]
)

# ------------------------------------------------------------------------------
# TAB 1: RINGKASAN & STOK (BQ3)
# ------------------------------------------------------------------------------
with tab1:
    in_stock_cnt = int((df["stock"] > 0).sum())
    oos_cnt = int((df["stock"] == 0).sum())
    oos_pct = (oos_cnt / len(df)) * 100
    po_pct = df["is_preorder_available"].mean() * 100

    c1, c2, c3, c4, c5 = st.columns(5)
    c1.metric("Total Produk", f"{len(df)}", f"dari {len(df_all)} katalog")
    c2.metric("Stok Tersedia", f"{in_stock_cnt}", f"{100 - oos_pct:.1f}%")
    c3.metric("Stok Habis", f"{oos_cnt}", f"{oos_pct:.1f}%")
    c4.metric("Median Harga", format_idr(df["price_idr"].median()))
    c5.metric("Bisa Pre-Order", f"{int(df['is_preorder_available'].sum())}", f"{po_pct:.1f}%")

    st.divider()
    col_left, col_right = st.columns([1.25, 1])

    with col_left:
        st.subheader("Stok Tersedia vs Habis per Kategori")
        stock_cat = (
            df.groupby(["category", "stock_status"])
            .size()
            .reset_index(name="jumlah")
        )
        cat_order = (
            df.groupby("category").size().sort_values(ascending=False).index.tolist()
        )
        fig_stock = px.bar(
            stock_cat,
            y="category",
            x="jumlah",
            color="stock_status",
            orientation="h",
            category_orders={"category": cat_order, "stock_status": ["Tersedia", "Habis"]},
            color_discrete_map={"Tersedia": BATIK_TEAL, "Habis": BATIK_CORAL},
            text_auto=True,
            labels={"category": "", "jumlah": "Jumlah Produk", "stock_status": "Status Stok"},
        )
        fig_stock.add_vline(
            x=3,
            line_dash="dash",
            line_color="#111827",
            annotation_text="Min. 3 berstok",
            annotation_position="top right",
        )
        fig_stock.update_layout(
            height=380, legend=dict(orientation="h", yanchor="bottom", y=1.02, x=0)
        )
        st.plotly_chart(fig_stock, use_container_width=True)

    with col_right:
        st.subheader("Sebaran Warna Utama (color_primary)")
        color_counts = (
            df["color_primary"]
            .value_counts()
            .reset_index()
        )
        color_counts.columns = ["color_primary", "jumlah"]
        fig_color = px.bar(
            color_counts,
            y="color_primary",
            x="jumlah",
            orientation="h",
            text_auto=True,
            color_discrete_sequence=[BATIK_ACCENT],
            labels={"color_primary": "", "jumlah": "Jumlah Produk"},
        )
        fig_color.update_layout(
            height=380,
            yaxis={"categoryorder": "total ascending"},
        )
        st.plotly_chart(fig_color, use_container_width=True)

    st.subheader("Matriks Kategori × Occasion")
    cat_occ = (
        pd.crosstab(df["category"], df["occasion"])
        .reindex(columns=[o for o in OCCASION_ORDER if o in df["occasion"].unique()], fill_value=0)
    )
    fig_heat = px.imshow(
        cat_occ,
        text_auto=True,
        color_continuous_scale="YlOrBr",
        aspect="auto",
        labels=dict(x="Occasion", y="Kategori", color="Jumlah"),
    )
    fig_heat.update_layout(height=360)
    st.plotly_chart(fig_heat, use_container_width=True)

# ------------------------------------------------------------------------------
# TAB 2: ANALISIS HARGA (BQ2)
# ------------------------------------------------------------------------------
with tab2:
    p1, p2, p3, p4 = st.columns(4)
    p1.metric("Harga Minimum", format_idr(df["price_idr"].min()))
    p2.metric("Median Harga", format_idr(df["price_idr"].median()))
    p3.metric("Rata-rata Harga", format_idr(df["price_idr"].mean()))
    p4.metric("Harga Maksimum", format_idr(df["price_idr"].max()))

    st.divider()
    st.subheader("Distribusi Harga per Kategori (Juta Rupiah)")
    cat_price_order = (
        df.groupby("category")["price_idr"].median().sort_values(ascending=False).index.tolist()
    )
    fig_box = px.box(
        df,
        y="category",
        x="price_juta",
        color="occasion",
        category_orders={"category": cat_price_order, "occasion": OCCASION_ORDER},
        color_discrete_map={
            "Formal": BATIK_PRIMARY,
            "Semi-Formal": BATIK_GOLD,
            "Kasual": BATIK_TEAL,
        },
        hover_data=["product_id", "product_name", "price_idr", "stock_status"],
        labels={
            "category": "",
            "price_juta": "Harga (Juta Rupiah)",
            "occasion": "Occasion",
        },
    )
    fig_box.update_layout(height=420, legend=dict(orientation="h", y=1.08))
    st.plotly_chart(fig_box, use_container_width=True)

    c_b1, c_b2 = st.columns(2)
    with c_b1:
        st.subheader("Rekomendasi 4 Filter Rentang Harga")
        bracket_df = (
            df["price_tier"]
            .value_counts()
            .reindex(PRICE_LABELS, fill_value=0)
            .reset_index()
        )
        bracket_df.columns = ["price_tier", "jumlah"]
        fig_br = px.bar(
            bracket_df,
            x="price_tier",
            y="jumlah",
            text_auto=True,
            color="price_tier",
            color_discrete_sequence=[BATIK_TEAL, BATIK_ACCENT, BATIK_GOLD, BATIK_PRIMARY],
            labels={"price_tier": "Price Bracket", "jumlah": "Jumlah Produk"},
        )
        fig_br.update_layout(showlegend=False, height=340)
        st.plotly_chart(fig_br, use_container_width=True)

    with c_b2:
        st.subheader("Median Harga: Satuan vs One Set & Occasion")
        occ_med = df.groupby("occasion")["price_idr"].median().reset_index()
        occ_med["kelompok"] = occ_med["occasion"]
        set_med = df.groupby("is_set")["price_idr"].median().reset_index()
        set_med["kelompok"] = set_med["is_set"].map(
            {False: "Satuan (Non-Set)", True: "One Set (is_set=True)"}
        )
        comp_med = pd.concat(
            [occ_med[["kelompok", "price_idr"]], set_med[["kelompok", "price_idr"]]],
            ignore_index=True,
        )
        comp_med["price_juta"] = comp_med["price_idr"] / 1_000_000.0
        fig_med = px.bar(
            comp_med,
            x="kelompok",
            y="price_juta",
            text=comp_med["price_idr"].apply(format_idr),
            color="kelompok",
            color_discrete_sequence=[
                BATIK_PRIMARY,
                BATIK_GOLD,
                BATIK_TEAL,
                BATIK_MUTED,
                BATIK_ACCENT,
            ],
            labels={"kelompok": "", "price_juta": "Median Harga (Juta Rp)"},
        )
        fig_med.update_traces(textposition="outside")
        fig_med.update_layout(showlegend=False, height=340)
        st.plotly_chart(fig_med, use_container_width=True)

    st.subheader("Ringkasan Statistik Harga per Kategori")
    cat_summary = (
        df.groupby("category")["price_idr"]
        .agg(Jumlah="count", Min="min", Median="median", Mean="mean", Max="max")
        .sort_values("Median", ascending=False)
        .reset_index()
    )
    for col in ["Min", "Median", "Mean", "Max"]:
        cat_summary[col] = cat_summary[col].apply(format_idr)
    st.dataframe(cat_summary, use_container_width=True, hide_index=True)

# ------------------------------------------------------------------------------
# TAB 3: KUALITAS DATA & SIZE HELPER (BQ1 & BQ4)
# ------------------------------------------------------------------------------
with tab3:
    col_q1, col_q2 = st.columns(2)

    with col_q1:
        st.subheader("BQ1: Kelengkapan Atribut Kritis (Shopee vs Website)")
        def pct_filled(frame: pd.DataFrame, col: str) -> float:
            if frame.empty:
                return 0.0
            if col == "harga_asli_non_dummy":
                return round((~frame["is_price_dummy"]).mean() * 100, 1)
            return round(
                frame[col].fillna("").astype(str).str.strip().ne("").mean() * 100, 1
            )

        check_cols = ["care_instructions", "material", "harga_asli_non_dummy", "source_url"]
        rows = []
        for col in check_cols:
            rows.append({"Atribut": col, "Sumber": "Keseluruhan", "Kelengkapan (%)": pct_filled(df, col)})
            for src in ["Shopee Resmi", "Website Resmi"]:
                sub = df[df["source_label"] == src]
                if not sub.empty:
                    rows.append({"Atribut": col, "Sumber": src, "Kelengkapan (%)": pct_filled(sub, col)})

        comp_plot = pd.DataFrame(rows)
        fig_comp = px.bar(
            comp_plot,
            y="Atribut",
            x="Kelengkapan (%)",
            color="Sumber",
            barmode="group",
            orientation="h",
            text_auto=".1f",
            color_discrete_map={
                "Keseluruhan": BATIK_PRIMARY,
                "Shopee Resmi": BATIK_ACCENT,
                "Website Resmi": BATIK_GOLD,
            },
            range_x=[0, 112],
        )
        fig_comp.update_layout(height=360, legend=dict(orientation="h", y=1.12))
        st.plotly_chart(fig_comp, use_container_width=True)

    with col_q2:
        st.subheader("BQ4: Distribusi size_helper_category per Sumber")
        size_src = (
            df.groupby(["size_helper_category", "source_label"])
            .size()
            .reset_index(name="jumlah")
        )
        sz_order = (
            df["size_helper_category"].value_counts().index.tolist()
        )
        fig_sz = px.bar(
            size_src,
            x="size_helper_category",
            y="jumlah",
            color="source_label",
            barmode="stack",
            text_auto=True,
            category_orders={"size_helper_category": sz_order},
            color_discrete_map={
                "Shopee Resmi": BATIK_PRIMARY,
                "Website Resmi": BATIK_ACCENT,
            },
            labels={
                "size_helper_category": "Kategori Size Helper",
                "jumlah": "Jumlah Produk",
                "source_label": "Sumber",
            },
        )
        fig_sz.update_layout(height=360, legend=dict(orientation="h", y=1.12))
        st.plotly_chart(fig_sz, use_container_width=True)

    st.divider()
    st.subheader("Kalkulator Interaktif: \"Cek Ukuran Saya\" (Perempuan)")
    if size_chart_df is None:
        st.warning("File `size_chart.csv` tidak ditemukan untuk menjalankan kalkulator ukuran.")
    else:
        sc_col1, sc_col2 = st.columns([1, 1.4])
        with sc_col1:
            bust_cm = st.number_input(
                "Lingkar Dada Badan Anda (cm)",
                min_value=70,
                max_value=140,
                value=96,
                step=1,
            )
            ease_label = st.radio(
                "Preferensi Kelonggaran Kain (Batik tidak melar)",
                options=["Pas Nyaman (+4 cm)", "Longgar (+6 cm)"],
                index=0,
            )
            ease_cm = 4 if "+4" in ease_label else 6
            target_chest = bust_cm + ease_cm

            valid_std = size_chart_df[
                size_chart_df["chest_cm"].notna()
            ].sort_values("chest_cm")
            matches = valid_std[valid_std["chest_cm"] >= target_chest]

            st.write(f"**Target lingkar dada baju:** `{target_chest} cm` ({bust_cm} + {ease_cm} cm)")
            if not matches.empty:
                best = matches.iloc[0]
                st.success(
                    f"Rekomendasi ukuran: **{best['size_label']}** "
                    f"(Lingkar Dada baju: **{int(best['chest_cm'])} cm**)"
                )
                note = str(best.get("ambiguity_notes", ""))
                if note and note != "nan":
                    st.caption(f"Catatan: {note}")
            else:
                st.warning(
                    "Target lingkar dada melebihi ukuran terbesar di tabel resmi (130 cm). "
                    "Disarankan **Request by PO / custom ukuran** melalui admin."
                )
            st.caption(
                "Catatan penting: Tabel size chart ini **khusus Perempuan** (`Kemeja Pria` & `Kain` "
                "tidak memakai perhitungan otomatis ini)."
            )

        with sc_col2:
            display_cols = [
                c
                for c in [
                    "size_label",
                    "chest_cm",
                    "waist_cm",
                    "hip_cm",
                    "shoulder_width_cm",
                    "long_sleeve_cm",
                    "sleeve_7_8_cm",
                    "garment_length_min_cm",
                    "garment_length_max_cm",
                ]
                if c in size_chart_df.columns
            ]
            st.dataframe(
                size_chart_df[display_cols],
                use_container_width=True,
                hide_index=True,
            )

# ------------------------------------------------------------------------------
# TAB 4: DEMO PRODUK SERUPA (BQ5)
# ------------------------------------------------------------------------------
with tab4:
    st.subheader("Simulasi Rekomendasi Proaktif Produk Serupa (Top-3 Berstok)")
    st.caption(
        "Aturan deterministik selaras dengan Tim AE: wajib `stock > 0` & `product_id != asal` → "
        "skor kecocokan: `category (+4)`, `occasion (+2)`, irisan `color (+2)`, "
        "`material sama (+1)`, `is_set sama (+1)` → tie-breaker selisih harga terkecil."
    )

    only_oos_picker = st.checkbox(
        "Tampilkan produk Stok Habis (0) terlebih dahulu", value=True
    )
    picker_df = df_all.sort_values("stock", ascending=True) if only_oos_picker else df_all
    if only_oos_picker:
        picker_df = df_all[df_all["stock"] == 0]

    options = picker_df["product_id"].tolist()
    labels_map = {
        row["product_id"]: (
            f"{row['product_id']} [{row['stock_status'].upper()}] — "
            f"{row['product_name']} ({row['category']} | {format_idr(row['price_idr'])})"
        )
        for _, row in picker_df.iterrows()
    }

    selected_pid = st.selectbox(
        "Pilih Produk Acuan",
        options=options,
        format_func=lambda x: labels_map.get(x, x),
    )

    if selected_pid:
        target = df_all[df_all["product_id"] == selected_pid].iloc[0]
        mat_display = (
            target["material"]
            if pd.notna(target["material"]) and str(target["material"]).strip() != ""
            else "Belum tercantum (NULL)"
        )
        st.info(
            f"**Produk Acuan:** `{target['product_id']}` — **{target['product_name']}**  \n"
            f"Kategori: **{target['category']}** · Occasion: **{target['occasion']}** · "
            f"Warna: **{target['color_detail']}** · Bahan: **{mat_display}** · "
            f"Harga: **{format_idr(target['price_idr'])}** · Status: **{target['stock_status']}**"
        )

        recs = recommend_similar(selected_pid, df_all, top_k=3)
        if recs.empty:
            st.warning("Tidak ditemukan produk alternatif berstok.")
        else:
            st.markdown("#### Rekomendasi Top-3 Alternatif Berstok (`stock > 0`)")
            rec_cols = st.columns(len(recs))
            for idx, (_, rec) in enumerate(recs.iterrows()):
                r_mat = (
                    rec["material"]
                    if pd.notna(rec["material"]) and str(rec["material"]).strip() != ""
                    else "Belum tercantum"
                )
                diff = int(rec["price_idr"] - target["price_idr"])
                diff_str = (
                    f"+{format_idr(diff)}" if diff > 0 else (f"-{format_idr(abs(diff))}" if diff < 0 else "Sama")
                )
                with rec_cols[idx]:
                    with st.container(border=True):
                        st.markdown(f"**#{idx + 1} · `{rec['product_id']}`** (Skor: **{int(rec['sim_score'])}/10**)")
                        st.markdown(f"**{rec['product_name']}**")
                        st.write(f"Harga: **{format_idr(rec['price_idr'])}** ({diff_str})")
                        st.caption(
                            f"Kategori: {rec['category']} | Occasion: {rec['occasion']}  \n"
                            f"Warna: {rec['color_detail']} | Bahan: {r_mat}  \n"
                            f"Ukuran: {rec['sizes_available']}"
                        )
                        st.success(rec["match_reasons"])

# ------------------------------------------------------------------------------
# TAB 5: EKSPLORASI DATA & REKOMENDASI
# ------------------------------------------------------------------------------
with tab5:
    st.subheader("Tabel Eksplorasi Katalog Terfilter")
    search_q = st.text_input(
        "Cari berdasarkan nama produk, ID, warna, atau bahan",
        placeholder="contoh: Janggan, Sutra, Hitam, BRK-039",
    )

    view_df = df.copy()
    if search_q.strip():
        q = search_q.strip().lower()
        view_df = view_df[
            view_df["product_id"].astype(str).str.lower().str.contains(q, na=False)
            | view_df["product_name"].astype(str).str.lower().str.contains(q, na=False)
            | view_df["color_detail"].astype(str).str.lower().str.contains(q, na=False)
            | view_df["material"].astype(str).str.lower().str.contains(q, na=False)
        ]

    show_cols = [
        "product_id",
        "product_name",
        "category",
        "occasion",
        "price_idr",
        "is_price_dummy",
        "color_primary",
        "sizes_available",
        "size_helper_category",
        "material",
        "stock_status",
        "is_preorder_available",
        "is_set",
        "source_label",
    ]
    st.caption(f"Menampilkan **{len(view_df)}** produk dari filter aktif.")
    st.dataframe(view_df[show_cols], use_container_width=True, hide_index=True)

    csv_bytes = view_df.to_csv(index=False).encode("utf-8")
    st.download_button(
        label="Unduh Data Terfilter (CSV)",
        data=csv_bytes,
        file_name="batik_riana_kesuma_filtered_v3.csv",
        mime="text/csv",
    )

    st.divider()
    st.subheader("Ringkasan Rekomendasi Actionable (Main Quest 3)")
    r1, r2, r3 = st.columns(3)
    with r1:
        st.markdown("#### Tim Full-Stack")
        st.markdown(
            "- Pasang **4 filter harga seimbang**: `< Rp1 Jt`, `Rp1–1,49 Jt`, `Rp1,5–2,49 Jt`, `≥ Rp2,5 Jt`.\n"
            "- Tambahkan badge/filter **`One Set`** (`is_set`, 14 produk) & **`Pre-Order`** (`59` produk).\n"
            "- Tampilkan pesan informatif untuk `material` & `care_instructions` bernilai `NULL`."
        )
    with r2:
        st.markdown("#### Tim AI Engineer")
        st.markdown(
            "- Aktifkan **guardrail anti-halusinasi** (dilarang menebak bahan pada 33 produk kosong & perawatan pada 100 produk).\n"
            "- Fokuskan `size_chart.csv` untuk produk perempuan; pisahkan pesan untuk `Kemeja Pria` (15) & `Kain` (7).\n"
            "- Kembalikan **Top-3 alternatif berstok** setiap kali stok/ukuran produk kosong."
        )
    with r3:
        st.markdown("#### Mitra UMKM")
        st.markdown(
            "- Lengkapi **panduan perawatan standar per bahan** & **size chart resmi pria**.\n"
            "- Seragamkan pencantuman **harga & ukuran** di website resmi (50% tanpa harga, 97,7% tanpa ukuran).\n"
            "- Kurangi pertanyaan berulang lewat DM dengan menampilkan informasi kunci di halaman produk."
        )
