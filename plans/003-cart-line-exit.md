# 003 — Collapse a removed cart line instead of deleting it in one frame

- **Status**: DONE
- **Commit**: 1aeea47
- **Severity**: MEDIUM
- **Category**: Missed opportunities (preventing a jarring change)
- **Estimated scope**: 1 file, about 20 lines

## Problem

Pressing the trash button on a cart line removes it from state at once. The row vanishes and every row below jumps up in the same frame, so the shopper loses their place and can't see what was removed.

```tsx
// src/pages/cart.tsx:39 — current
{rows.map(r => <Item key={`${r.productId}-${r.size}`} className="flex-wrap">
```

```tsx
// src/pages/cart.tsx:51-53 — current
<Button size="icon-sm" variant="ghost" aria-label={t('cart.removeAria', {name: r.product.name, size: r.size})} onClick={() => remove(r.productId, r.size)}>
  <Icon icon={TrashCan}/>
</Button>
```

`remove` comes from `useCart()` (`src/lib/cart-provider.tsx:54`) and filters the line out immediately.

## Target

On click, the row's measured height is pinned. Then `height`, `padding-block` and `opacity` transition to 0 over `var(--dur-state)` (160ms) with `var(--ease-out)` = `cubic-bezier(0.2, 0.8, 0.2, 1)`. Only after that does `remove()` run. Rows below slide up smoothly, and the order summary updates when the row is gone.

Measured height is the documented exception to "animate only transform/opacity". It is acceptable here because the cart is short and this runs occasionally, not every frame.

Exact behavior:
- Reduced motion (`matchMedia('(prefers-reduced-motion: reduce)').matches`): call `remove()` immediately. Glaze sets `--dur-state: 0ms` there, and a 0ms transition never fires `transitionend`.
- Re-entrancy: if the row already has `data-leaving`, ignore further clicks.
- Completion: call `remove()` once, either on the `transitionend` whose `propertyName` is `height` or on a 400ms fallback timer, whichever comes first. The fallback covers background tabs, where transitions may not fire.

## Repo conventions to follow

- Glaze tokens via Tailwind (`duration-(--dur-state)`, `ease-out`). No raw ms in class names. The 400ms fallback is a safety timeout, not an animation value.
- Glaze's `Item` renders a `div` with `data-slot="item"` and `role="listitem"` (`src/components/glaze/ui/item.tsx:55-66`), and it merges `className`.
- Exemplar of a data-attribute state variant: `data-ending-style:opacity-0` in `src/components/glaze/ui/sheet.tsx`.

## Steps

1. In `src/pages/cart.tsx`, inside `CartPage`, after `const link = useNavLink();`, add:

   ```tsx
   const removeLine = (row: HTMLElement | null, productId: string, size: Size) => {
     if (!row || matchMedia('(prefers-reduced-motion: reduce)').matches) return remove(productId, size);
     if ('leaving' in row.dataset) return;
     let done = false;
     const finish = () => { if (!done) { done = true; remove(productId, size); } };
     row.style.height = `${row.offsetHeight}px`;
     row.getBoundingClientRect();
     row.dataset.leaving = '';
     row.addEventListener('transitionend', e => { if (e.propertyName === 'height') finish(); });
     setTimeout(finish, 400);
   };
   ```

   Add `import type {Size} from '@/data/products';` with the other imports. Keep the import order consistent with the file, so `@/data/...` goes before `@/lib/...`.
2. Change the `Item` className from `"flex-wrap"` to:
   `"flex-wrap overflow-hidden transition-[height,padding-block,opacity] duration-(--dur-state) ease-out data-leaving:h-0! data-leaving:py-0 data-leaving:opacity-0"`
   The `!` on `h-0` is required so it beats the inline pixel height set in step 1.
3. Change the trash button's `onClick` to:
   `onClick={e => removeLine(e.currentTarget.closest<HTMLElement>('[data-slot="item"]'), r.productId, r.size)}`

## Boundaries

- Do NOT change `cart-provider.tsx` or the `remove` API.
- Do NOT animate quantity changes, the order summary or the empty state.
- Do NOT add a motion library or keyframes.
- Removing the last line still shows the empty state right after the collapse. That is expected; do not animate the empty state.
- If the excerpts do not match (drift since 1aeea47), or `npm run lint:glaze` rejects `data-leaving:h-0!`, STOP and report.

## Verification

- **Mechanical**: `npx tsc -b`, `npm run lint`, `npm run lint:glaze` and `npm run build` pass. `npm run e2e` passes 16/16 (the cart flow test removes and edits lines).
- **Feel check**: add 3 different products to the cart, open `/keranjang`:
  - Remove the middle line: it fades and folds shut and the last line glides up, with no jump. The order total updates once the row is gone.
  - Click the trash button twice quickly: the line is removed once, and the other lines are untouched.
  - Remove two lines in quick succession: each collapses on its own and nothing gets stuck half-open.
  - In the DevTools Animations panel at 10%: height, padding and opacity move together, and the row's contents never spill outside it (`overflow-hidden`).
  - With `prefers-reduced-motion: reduce` emulated, the line disappears instantly.
  - Keyboard: Tab to the trash button and press Enter. It behaves the same.
- **Done when**: the three edits are in, all checks pass, and no row stays in the DOM with `data-leaving` after 400ms.
