import {toast} from '@/components/glaze/ui/toast';
import {productPhoto, type Product, type Size} from '@/data/products';

export function addedToast({product, size, title, viewCart, onViewCart}: {product: Product; size: Size; title: string; viewCart: string; onViewCart: () => void}) {
  toast(
    <span className="flex items-center gap-3">
      <img src={productPhoto(product.id)} alt="" width={40} height={50} className="h-12.5 w-10 shrink-0 rounded-tag bg-field object-cover"/>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="type-label text-text-1">{title}</span>
        <span className="truncate type-body-sm text-text-2">{product.name} · {size}</span>
      </span>
    </span>,
    {action: {label: viewCart, onClick: onViewCart}},
  );
}
