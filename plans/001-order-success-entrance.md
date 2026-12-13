# 001 — Give the order confirmation one entrance

- **Status**: DONE
- **Commit**: 1aeea47
- **Severity**: LOW
- **Category**: Missed opportunities (delight budget)
- **Estimated scope**: 1 file, 1 line changed

## Problem

After a successful checkout the form is swapped for the confirmation card in one frame. This is the rarest and most emotional moment in the store (once per order), and it currently teleports in with no bridge from the form the shopper just submitted.

```tsx
// src/pages/checkout.tsx:46 — current
if (order) return <div className="mx-auto max-w-xl px-4 py-16">
  <Card role="group" aria-labelledby="sukses">
```

## Target

The confirmation container enters once, on mount, from 8px below and fully transparent, using CSS `@starting-style` through Tailwind v4's `starting:` variant. No JavaScript, no keyframes, no stagger. It is one entrance for the whole container, so the items inside the card do not animate separately.

```tsx
// src/pages/checkout.tsx:46 — target
if (order) return <div className="mx-auto max-w-xl px-4 py-16 transition-[opacity,translate] duration-(--dur-overlay) ease-out starting:opacity-0 motion-safe:starting:translate-y-2">
```

Values:
- Properties: `opacity` and `translate` only. Tailwind v4's `translate-y-*` writes the `translate` property, not `transform`.
- Duration: `var(--dur-overlay)` = 200ms.
- Easing: `var(--ease-out)` = `cubic-bezier(0.2, 0.8, 0.2, 1)`. This is Glaze's own token, which is what Tailwind's `ease-out` maps to inside `.glaze`.
- Distance: `translate-y-2` = 8px. Never start from `scale(0)` and never use a large offset.
- Reduced motion: the movement is gated with `motion-safe:`. Glaze already sets `--dur-overlay: 0ms` under `prefers-reduced-motion: reduce` (`src/components/glaze/tokens.css:240`), so the card simply appears. That is the repo's settled decision, so do not override it.

## Repo conventions to follow

- Motion uses Glaze tokens through Tailwind: `duration-(--dur-*)` and `ease-out`. Never write a raw ms value or a cubic-bezier.
- Exemplar: `src/components/glaze/ui/toast.tsx:218-219` enters with `transition-[translate,opacity] duration-(--dur-overlay) ease-out data-starting-style:translate-y-2 data-starting-style:opacity-0`. It is the same recipe; this plan uses `starting:` because there is no Base UI `data-starting-style` here.

## Steps

1. In `src/pages/checkout.tsx`, find the line `if (order) return <div className="mx-auto max-w-xl px-4 py-16">`. Replace only its `className` value with:
   `mx-auto max-w-xl px-4 py-16 transition-[opacity,translate] duration-(--dur-overlay) ease-out starting:opacity-0 motion-safe:starting:translate-y-2`

## Boundaries

- Do NOT animate the `Card`, `DataListItem` rows or `CopyButton` individually.
- Do NOT add keyframes, `useEffect` mount flags or a motion library.
- Do NOT touch the checkout form or any other page.
- If the line does not match the excerpt above (the code drifted since commit 1aeea47), STOP and report instead of improvising.

## Verification

- **Mechanical**: `npx tsc -b`, `npm run lint`, `npm run lint:glaze` and `npm run build` all pass. Run `grep -o "starting-style" dist/assets/*.css | head -1` and confirm it prints `starting-style`, which means Tailwind emitted the rule.
- **Feel check**: run the API (`cd server && PORT=3000 npm run dev`) and `npm run dev`, add an item, go through checkout and submit:
  - The confirmation card fades up about 8px and settles. It should read as the page "landing", not as a slide.
  - In the DevTools Animations panel at 10%, confirm it starts moving immediately. An ease-out curve has no slow start.
  - With `prefers-reduced-motion: reduce` emulated (Rendering panel), the card appears with no movement.
- **Done when**: the class string matches the target exactly and all four mechanical checks pass.
