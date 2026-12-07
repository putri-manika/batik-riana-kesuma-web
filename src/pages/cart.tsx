import {Link} from 'react-router';
import {Icon, TrashCan} from '@/components/glaze/icon';
import {Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator} from '@/components/glaze/ui/breadcrumb';
import {Button} from '@/components/glaze/ui/button';
import {Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle} from '@/components/glaze/ui/empty-state';
import {Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemLink, ItemMedia, ItemTitle} from '@/components/glaze/ui/item';
import {NumberInput} from '@/components/glaze/ui/number-input';
import {OrderSummary} from '@/components/shop/order-summary';
import {ProductThumb} from '@/components/shop/product-image';
import {useCart} from '@/lib/cart';
import {formatRupiah} from '@/lib/format';
import {useNavLink} from '@/lib/use-nav-link';
import {useDocumentTitle} from '@/lib/use-title';

export function CartPage() {
  useDocumentTitle('Keranjang');
  const {rows, setQuantity, remove} = useCart();
  const link = useNavLink();

  if (!rows.length) return <div className="mx-auto max-w-xl px-4 py-16">
    <Empty>
      <EmptyHeader>
        <EmptyTitle>Keranjang kamu masih kosong</EmptyTitle>
        <EmptyDescription>Pilih batik dari katalog, atau minta saran ke asisten.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent><Button render={<Link to="/katalog"/>} nativeButton={false} size="sm">Lihat katalog</Button></EmptyContent>
    </Empty>
  </div>;

  return <div className="mx-auto flex max-w-288 flex-col gap-6 px-4 pt-6">
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem><BreadcrumbLink render={<Link to="/"/>}>Beranda</BreadcrumbLink></BreadcrumbItem>
        <BreadcrumbSeparator/>
        <BreadcrumbItem><BreadcrumbPage>Keranjang</BreadcrumbPage></BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
    <h1 className="type-title text-text-1">Keranjang</h1>
    <div className="grid items-start gap-6 md:grid-cols-3">
      <ItemGroup aria-label="Barang di keranjang" className="md:col-span-2">
        {rows.map(r => <Item key={`${r.productId}-${r.size}`} className="flex-wrap">
          <ItemMedia variant="image"><ProductThumb motif={r.product.motif}/></ItemMedia>
          <ItemContent className="min-w-44">
            <ItemTitle><ItemLink {...link(`/produk/${r.productId}`)}>{r.product.name}</ItemLink></ItemTitle>
            <ItemDescription>
              {r.quantity > 1
                ? `Ukuran ${r.size}, ${formatRupiah(r.product.price)} (${formatRupiah(r.lineTotal)})`
                : `Ukuran ${r.size}, ${formatRupiah(r.product.price)}`}
            </ItemDescription>
          </ItemContent>
          <ItemActions className="ms-auto">
            <NumberInput size="sm" className="w-28" value={r.quantity} min={1} max={r.product.stock[r.size] ?? 1} aria-label={`Jumlah ${r.product.name}`} onValueChange={v => v && setQuantity(r.productId, r.size, v)}/>
            <Button size="icon-sm" variant="ghost" aria-label={`Hapus ${r.product.name} ukuran ${r.size}`} onClick={() => remove(r.productId, r.size)}>
              <Icon icon={TrashCan}/>
            </Button>
          </ItemActions>
        </Item>)}
      </ItemGroup>
      <OrderSummary footer={<>
        <Button render={<Link to="/katalog"/>} nativeButton={false} size="sm" variant="secondary">Belanja lagi</Button>
        <Button render={<Link to="/checkout"/>} nativeButton={false} size="sm">Lanjut ke checkout</Button>
      </>}/>
    </div>
  </div>;
}
