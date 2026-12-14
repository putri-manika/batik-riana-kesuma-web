# Animation plans

Written against commit `1aeea47`. Each plan is self-contained and can be handed to any agent or run with `improve-animations execute plans/<file>`.

| # | Plan | Severity | Status |
| --- | --- | --- | --- |
| 001 | [Give the order confirmation one entrance](001-order-success-entrance.md) | LOW | DONE |
| 002 | [Fade lazy photos in when they finish loading](002-photo-fade-in-on-load.md) | MEDIUM | DONE |
| 003 | [Collapse a removed cart line instead of deleting it in one frame](003-cart-line-exit.md) | MEDIUM | DONE |
| 004 | [Morph the card photo into the product page photo](004-card-to-detail-view-transition.md) | LOW | DONE |

## Recommended order

1. **002**: the cheapest change (opacity only) and it is seen on every browse.
2. **001**: a one-line change on the rarest, most emotional screen.
3. **003**: the most logic (a measured-height collapse), confined to `cart.tsx`.
4. **004**: try it last and judge it by feel. Reverting it is an acceptable result.

## Dependencies

- 004 after 002: both edit the `<img>` area of `ProductImage` in `src/components/shop/product-image.tsx` and its callers. Running them in order avoids conflicting edits.
- 004 adds rules to `src/brand.css`. At the time of writing that file had uncommitted changes (`.type-menu`, `.type-brand` as plain classes). Commit or settle those first.
- 001 and 003 are independent of everything else.

## Deliberately not planned

- The menu links appearing one after another, the catalog grid re-sorting, the size-check result alert, scroll-reveal sections and a theme-switch crossfade were all rejected. Each is either frequent, keyboard-driven, data being read, or banned by Glaze.
