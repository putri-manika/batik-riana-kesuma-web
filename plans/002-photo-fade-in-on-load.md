# 002 — Fade lazy photos in when they finish loading

- **Status**: DONE
- **Commit**: 1aeea47
- **Severity**: MEDIUM
- **Category**: Missed opportunities (preventing a jarring change)
- **Estimated scope**: 2 files, 4 `<img>` elements

## Problem

Every product and campaign photo uses `loading="lazy"`. On a slow connection each one pops onto the grey `bg-field` placeholder in a single frame while the shopper is scrolling the grid. Many photos popping at different times reads as broken.

```tsx
// src/components/shop/product-image.tsx:111-120 — current
: <img
    src={productPhoto(id)}
    alt={label}
    width={720}
    height={720}
    loading="lazy"
    decoding="async"
    onError={() => setFailed(true)}
    className="size-full object-cover transition-transform duration-(--dur-slide) ease-out motion-safe:group-hover:scale-103"
  />}
```

```tsx
// src/pages/home.tsx:71 — current (category circles)
<img src={productPhoto(cover.id)} alt="" width={720} height={720} loading="lazy" decoding="async" className="size-full object-cover transition-transform duration-(--dur-slide) ease-out motion-safe:group-hover:scale-105"/>
```

```tsx
// src/pages/home.tsx:101 and :120 — current (campaign photos, same shape)
{['runway-1', 'runway-2'].map((name, i) => <img key={name} src={`/images/campaign/${name}.webp`} alt={t('home.runwayPhoto')} width={720} height={1280} loading="lazy" decoding="async" className={`aspect-9/16 w-full rounded-panel object-cover ${i === 1 ? 'mt-10' : ''}`}/>)}
{['spotlight-1', 'spotlight-2'].map((name, i) => <img key={name} src={`/images/campaign/${name}.webp`} alt={t('home.spotlightPhoto')} width={720} height={1280} loading="lazy" decoding="async" className={`aspect-9/16 w-full rounded-panel object-cover ${i === 1 ? 'mt-10' : ''}`}/>)}
```

## Target

Each photo starts at `opacity: 0`. On `load` it gets a `data-loaded` attribute and transitions to `opacity: 1` over `var(--dur-slide)` (200ms) with `var(--ease-out)` = `cubic-bezier(0.2, 0.8, 0.2, 1)`. It is opacity only: no scale, no blur, no translate.

The attribute is set straight on the DOM node in `onLoad`: `onLoad={e => { e.currentTarget.dataset.loaded = ''; }}`. This avoids React state and re-renders, and React never manages that attribute, so it is never overwritten.

Where an image already has a hover `scale` transition, the transition list must carry both properties. Tailwind v4's `scale-*` writes the `scale` property:

- Product image and category circles: `transition-[opacity,scale] duration-(--dur-slide) ease-out opacity-0 data-loaded:opacity-100` plus the existing `motion-safe:group-hover:scale-*`.
- Campaign photos: `transition-opacity duration-(--dur-slide) ease-out opacity-0 data-loaded:opacity-100`.

Reduced motion: Glaze sets `--dur-slide: 0ms` under `prefers-reduced-motion: reduce` (`src/components/glaze/tokens.css:240`), so photos appear without fading. That is the repo's settled decision, so leave it.

## Repo conventions to follow

- Glaze tokens via Tailwind (`duration-(--dur-slide)`, `ease-out`), never raw ms or cubic-bezier values.
- Data-attribute variants (`data-loaded:`) are how this codebase styles state. Exemplar: Glaze components use `data-starting-style:` and `data-open:` throughout `src/components/glaze/ui/sheet.tsx`.

## Steps

1. `src/components/shop/product-image.tsx`, inside `ProductImage`, on the `<img>`:
   - Add the prop `onLoad={e => { e.currentTarget.dataset.loaded = ''; }}`.
   - Change `className` to:
     `size-full object-cover opacity-0 transition-[opacity,scale] duration-(--dur-slide) ease-out data-loaded:opacity-100 motion-safe:group-hover:scale-103`
2. `src/pages/home.tsx:71`, category circle `<img>`:
   - Add the same `onLoad` prop.
   - Change `className` to:
     `size-full object-cover opacity-0 transition-[opacity,scale] duration-(--dur-slide) ease-out data-loaded:opacity-100 motion-safe:group-hover:scale-105`
3. `src/pages/home.tsx:101` and `:120`, the runway and spotlight `<img>` maps:
   - Add the same `onLoad` prop to each.
   - Change the template string to:
     `` `aspect-9/16 w-full rounded-panel object-cover opacity-0 transition-opacity duration-(--dur-slide) ease-out data-loaded:opacity-100 ${i === 1 ? 'mt-10' : ''}` ``

## Boundaries

- Do NOT touch `ProductThumb` (cart and chat thumbnails). They are small and already loaded by the time those views open.
- Do NOT add React state, a shared image component or a library.
- Do NOT change `loading`, `decoding`, `width`, `height` or the `onError` fallback.
- If any excerpt above does not match the file (drift since 1aeea47), STOP and report.

## Verification

- **Mechanical**: `npx tsc -b`, `npm run lint`, `npm run lint:glaze` and `npm run build` pass. `npm run e2e` (with the API on :3000 and Vite on :5173) passes 16/16, including "shows the product photo", which checks `complete && naturalWidth > 0`.
- **Feel check**:
  - DevTools → Network → "Slow 4G" with cache disabled, open `/katalog` and scroll: photos fade onto the grey tile instead of popping. No tile stays blank after its photo loads.
  - Reload with cache enabled: photos still appear with at most a 200ms fade, with no flash of an empty tile lasting longer than that.
  - Hover a product card on desktop: the 3% zoom still runs at the same speed as before.
  - Break one photo URL temporarily (rename a file in `public/images/products/`): the motif fallback still shows. Revert the rename afterwards.
  - With `prefers-reduced-motion: reduce` emulated, photos appear without fading.
- **Done when**: all four images carry `opacity-0 … data-loaded:opacity-100` plus the `onLoad` handler, and e2e passes.
