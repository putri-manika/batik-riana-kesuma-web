# 004 — Morph the card photo into the product page photo

- **Status**: DONE
- **Commit**: 1aeea47
- **Severity**: LOW
- **Category**: Missed opportunities (spatial consistency)
- **Estimated scope**: 3 files, about 15 lines
- **Depends on**: nothing, but run it after 002, because both touch the `ProductImage` `<img>`.

## Problem

Clicking a product card swaps the whole page in one frame. The small card photo and the large photo on the product page are the same image, but nothing connects them, so the shopper has to find the product again on the new page.

```tsx
// src/components/shop/product-card.tsx:19-23 — current
<a
  {...link(`/produk/${product.id}`)}
  data-control=""
  className='after:absolute after:inset-0 after:rounded-panel after:content-[""] hover:underline hover:decoration-1 hover:underline-offset-2'
>{product.name}</a>
```

```ts
// src/lib/use-nav-link.ts — current
return (href: string) => ({
  href,
  onClick: (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(href);
  },
});
```

```tsx
// src/pages/product.tsx:91-96 — current
<ProductImage
  id={product.id}
  label={t('shop.photoOf', {name: product.name})}
  motif={product.name}
  className="self-start md:sticky md:top-20 md:col-span-7"
/>
```

## Target

Clicking a product card runs a same-document View Transition. Only the clicked card's photo frame carries `view-transition-name: product-photo`, assigned just before navigating. The product page photo frame always carries the same name, so the browser morphs one into the other. The rest of the page crossfades.

Values:
- Photo group: `animation-duration: 250ms`, `animation-timing-function: cubic-bezier(0.77, 0, 0.175, 1)` (strong ease-in-out, for an element moving across the screen). Glaze has no ease-in-out token, so this curve is written once in `src/brand.css`, next to the other project-level overrides.
- Page crossfade (root): `animation-duration: 150ms`, so the page change stays quicker than the photo move.
- Reduced motion: every view-transition animation is set to `none`, so navigation is instant.
- Browsers without View Transitions (Firefox < 144, older Safari) navigate exactly as today. React Router falls back on its own.
- Only card → product page. Back/forward, menu links and every other navigation stay instant. Browsing is frequent, and only this one hop gains anything from the spatial link.

## Repo conventions to follow

- `src/brand.css` holds project-level CSS outside Glaze tokens, as plain CSS that Tailwind does not process (see `.type-menu` and `#nl-badge-frame` there). Put the view-transition rules there.
- Navigation goes through `useNavLink()` (`src/lib/use-nav-link.ts`). Extend it with an optional argument rather than adding a second hook.
- React Router is `^8.5.3`. Its `navigate(to, {viewTransition: true})` option wraps the update in `document.startViewTransition`. Confirm the option exists in `node_modules/react-router` types before relying on it; if it does not, STOP and report.

## Steps

1. `src/lib/use-nav-link.ts`: let callers opt in to a view transition.

   ```ts
   return (href: string, opts?: {viewTransition?: boolean; before?: (e: MouseEvent<HTMLAnchorElement>) => void}) => ({
     href,
     onClick: (e: MouseEvent<HTMLAnchorElement>) => {
       if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
       e.preventDefault();
       opts?.before?.(e);
       navigate(href, opts?.viewTransition ? {viewTransition: true} : undefined);
     },
   });
   ```

   There is an existing comment above `useNavLink`. If it is no longer accurate, prefix it with `// TODO-UPDATE-COMMENT: <reason>` on one line and `// ---` on the next. Do not add new comments.
2. `src/components/shop/product-card.tsx`: on the name link, replace `{...link(`/produk/${product.id}`)}` with:

   ```tsx
   {...link(`/produk/${product.id}`, {
     viewTransition: true,
     before: e => {
       const frame = e.currentTarget.closest('article')?.querySelector('img')?.parentElement;
       if (frame) frame.style.viewTransitionName = 'product-photo';
     },
   })}
   ```
   This names the photo's 4:5 wrapper `div` (the element `ProductImage` renders around the `<img>`), not the `<img>` itself, so both ends of the morph are the same kind of box.
3. `src/pages/product.tsx:91-96`: add `[view-transition-name:product-photo]` to the `ProductImage` `className`. `ProductImage` puts `className` on that same wrapper `div`.
4. `src/brand.css`: append

   ```css
   ::view-transition-group(product-photo) { animation-duration: 250ms; animation-timing-function: cubic-bezier(0.77, 0, 0.175, 1); }
   ::view-transition-old(root), ::view-transition-new(root) { animation-duration: 150ms; }
   @media (prefers-reduced-motion: reduce) {
     ::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) { animation: none !important; }
   }
   ```

## Boundaries

- Do NOT add `viewTransition` to any other link, the menu or the browser back button.
- Do NOT give card photos a permanent `view-transition-name`. Names must be unique per page, and home can list the same product twice.
- Do NOT touch `ProductThumb`, the cart or the chat.
- Do NOT add a library or animate anything other than the photo group and the root crossfade.
- If `navigate` in React Router 8 does not accept `{viewTransition: true}`, or the code does not match the excerpts (drift since 1aeea47), STOP and report.

## Verification

- **Mechanical**: `npx tsc -b`, `npm run lint`, `npm run lint:glaze` and `npm run build` pass. `npm run e2e` passes 16/16 (the e2e tests click cards and land on product pages).
- **Feel check** (this one must be judged by eye; code alone can't tell if it feels right):
  - In Chrome or Safari 18+, click a card in `/katalog`: the photo grows from its grid spot to the large photo on the left, and the rest of the page crossfades quickly. It must feel like one object moving, not two images swapping.
  - DevTools Animations panel at 10%: the photo keeps its 4:5 crop for the whole move and never squashes. Movement eases in and out with no hard stop.
  - Click a card on mobile width (390): the photo grows to full width at the top. If it feels slower than tapping a plain link, report it. A no-go is a valid outcome for this plan.
  - Back button: instant, no morph.
  - Cmd/Ctrl-click a card: opens a new tab, no transition, and no leftover `view-transition-name` on the card. Reload the list to confirm.
  - With `prefers-reduced-motion: reduce` emulated: instant navigation.
  - In Firefox, if it has no support: plain instant navigation, no errors in the console.
- **Done when**: steps 1–4 are in, checks pass, and a human has signed off on the feel check, or rejected it and the change is reverted.
