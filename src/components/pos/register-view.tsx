import {useEffect, useMemo, useState, type KeyboardEvent} from 'react';
import {
  computeDiscount,
  suggestedCashAmounts,
  type DiscountType,
  type HeldOrder,
  type PosPaymentMethod,
  type PosSale,
  type ShowroomName,
} from '@shared/pos';
import {
  Bookmark,
  Close,
  Icon,
  Percent,
  Printer,
  Receipt,
  TrashCan,
  UserAvatar,
  WhatsApp,
} from '@/components/glaze/icon';
import {Badge} from '@/components/glaze/ui/badge';
import {Button} from '@/components/glaze/ui/button';
import {Chip, ChipGroup} from '@/components/glaze/ui/chip';
import {CopyButton} from '@/components/glaze/ui/copy-button';
import {
  Dialog,
  DialogAction,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/glaze/ui/dialog';
import {Empty, EmptyDescription, EmptyHeader, EmptyTitle} from '@/components/glaze/ui/empty-state';
import {Field, FieldGroup, FieldLabel} from '@/components/glaze/ui/field';
import {Input} from '@/components/glaze/ui/input';
import {Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle} from '@/components/glaze/ui/item';
import {NumberInput} from '@/components/glaze/ui/number-input';
import {ScrollArea} from '@/components/glaze/ui/scroll-area';
import {SegmentedControl, SegmentedControlItem} from '@/components/glaze/ui/segmented-control';
import {Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle} from '@/components/glaze/ui/sheet';
import {Status} from '@/components/glaze/ui/status';
import {Textarea} from '@/components/glaze/ui/textarea';
import {toast} from '@/components/glaze/ui/toast';
import {ProductThumb} from '@/components/shop/product-image';
import {
  categoryLabels,
  inStockSizes,
  isIfwProduct,
  matchesText,
  sizeOrder,
  totalStock,
  type Category,
  type Product,
  type Size,
} from '@/data/products';
import {ApiError} from '@/lib/api';
import {useCatalog} from '@/lib/catalog';
import {formatRupiah} from '@/lib/format';
import {useLocale} from '@/lib/i18n/locale-context';
import {useLabels} from '@/lib/i18n/use-labels';
import {createPosSale} from '@/lib/pos-api';
import {ensureDemoHeldOrders, removeHeldOrder, saveHeldOrder} from '@/lib/pos-held';
import {posReceiptWhatsappUrl} from '@/lib/pos-receipt';
import {QrisCodeSvg} from './qris-preview';
import {ReceiptView} from './receipt-view';

type SlipLine = {
  product: Product;
  size: Size;
  quantity: number;
};

type SlipProps = {
  showroom: ShowroomName;
  lines: SlipLine[];
  piecesCount: number;
  heldCount: number;
  subtotal: number;
  discountAmount: number;
  discountReason: string;
  total: number;
  customerName: string;
  payment: PosPaymentMethod;
  onPaymentChange: (p: PosPaymentMethod) => void;
  cashInput: string;
  onCashInputChange: (v: string) => void;
  paymentRef: string;
  onPaymentRefChange: (v: string) => void;
  submitting: boolean;
  canSubmit: boolean;
  onUpdateQty: (productId: string, size: Size, qty: number | null) => void;
  onRemoveLine: (productId: string, size: Size) => void;
  onClearSlip: () => void;
  onOpenHeld: () => void;
  onOpenHold: () => void;
  onOpenCustomer: () => void;
  onOpenDiscount: () => void;
  onOpenQris: () => void;
  onSubmitSale: () => void;
};

function OrderSlipBody({
  showroom,
  lines,
  piecesCount,
  heldCount,
  subtotal,
  discountAmount,
  discountReason,
  total,
  customerName,
  payment,
  onPaymentChange,
  cashInput,
  onCashInputChange,
  paymentRef,
  onPaymentRefChange,
  submitting,
  canSubmit,
  onUpdateQty,
  onRemoveLine,
  onClearSlip,
  onOpenHeld,
  onOpenHold,
  onOpenCustomer,
  onOpenDiscount,
  onOpenQris,
  onSubmitSale,
}: SlipProps) {
  const {t} = useLocale();
  const parsedCash = Number(cashInput.replace(/[^\d]/g, '')) || 0;
  const cashDiff = parsedCash - total;
  const cashPills = useMemo(() => suggestedCashAmounts(total), [total]);

  return <div className="flex h-full min-h-0 flex-col">
    <div className="flex items-center justify-between gap-2 border-b border-line-faint px-4 py-3">
      <div className="flex min-w-0 items-center gap-2">
        <h2 className="type-heading-sm text-text-1">{t('pos.orderSlip')}</h2>
        {piecesCount > 0 && <Badge size="sm">{t('pos.piecesCount', {count: piecesCount})}</Badge>}
      </div>
      <div className="flex items-center gap-1">
        <Button variant="secondary" size="sm" onClick={onOpenHeld}>
          {t('pos.heldList', {count: heldCount})}
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          disabled={!lines.length}
          aria-label={t('pos.holdOrder')}
          onClick={onOpenHold}
        >
          <Icon icon={Bookmark}/>
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          disabled={!lines.length}
          aria-label={t('pos.clearSlip')}
          onClick={onClearSlip}
        >
          <Icon icon={TrashCan}/>
        </Button>
      </div>
    </div>

    <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
      {!lines.length
        ? <Empty size="sm" variant="plain">
            <EmptyHeader>
              <EmptyTitle icon={Receipt}>{t('pos.emptySlip')}</EmptyTitle>
            </EmptyHeader>
          </Empty>
        : <ItemGroup>
            {lines.map(line => {
              const maxQty = Math.max(line.quantity, line.product.stock[line.size] ?? line.quantity);
              return <Item key={`${line.product.id}-${line.size}`} size="sm">
                <ItemMedia variant="image">
                  <ProductThumb id={line.product.id} motif={line.product.name}/>
                </ItemMedia>
                <ItemContent>
                  <ItemTitle>{line.product.name}</ItemTitle>
                  <div className="flex items-center gap-1.5">
                    <Badge size="sm">{line.size}</Badge>
                    <span className="type-code-xs text-text-3">{line.product.id}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1.5">
                    <div className="w-28">
                      <NumberInput
                        size="sm"
                        min={1}
                        max={maxQty}
                        value={line.quantity}
                        onValueChange={v => onUpdateQty(line.product.id, line.size, v)}
                        aria-label={line.product.name}
                      />
                    </div>
                    <span className="type-label-sm text-text-1 data">
                      {formatRupiah(line.product.price * line.quantity)}
                    </span>
                  </div>
                </ItemContent>
                <ItemActions>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`${t('pos.deleteHeld')} ${line.product.name}`}
                    onClick={() => onRemoveLine(line.product.id, line.size)}
                  >
                    <Icon icon={Close}/>
                  </Button>
                </ItemActions>
              </Item>;
            })}
          </ItemGroup>}
    </div>

    <div className="flex flex-col gap-3 border-t border-line-faint bg-paper px-4 py-3">
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" size="sm" className="w-full justify-start" onClick={onOpenCustomer}>
          <Icon icon={UserAvatar}/>
          <span className="truncate">{customerName.trim() || t('pos.customerBtn')}</span>
        </Button>
        <Button variant="secondary" size="sm" className="w-full justify-start" onClick={onOpenDiscount}>
          <Icon icon={Percent}/>
          <span className="truncate">{discountAmount > 0 ? `-${formatRupiah(discountAmount)}` : t('pos.discountBtn')}</span>
        </Button>
      </div>

      <SegmentedControl
        fill
        size="sm"
        value={payment}
        onValueChange={v => onPaymentChange(v as PosPaymentMethod)}
        aria-label={t('pos.receiptPayment')}
      >
        <SegmentedControlItem value="cash">{t('pos.paymentCash')}</SegmentedControlItem>
        <SegmentedControlItem value="qris">{t('pos.paymentQris')}</SegmentedControlItem>
        <SegmentedControlItem value="card">{t('pos.paymentCard')}</SegmentedControlItem>
        <SegmentedControlItem value="transfer">{t('pos.paymentTransfer')}</SegmentedControlItem>
      </SegmentedControl>

      {payment === 'cash'
        ? <div className="flex flex-col gap-2">
            {total > 0 && <div className="flex flex-wrap gap-1.5">
              {cashPills.map(amt => <Button
                key={amt}
                variant="secondary"
                size="sm"
                onClick={() => onCashInputChange(String(amt))}
              >
                {amt === total ? t('pos.exactCash') : formatRupiah(amt)}
              </Button>)}
            </div>}
            <Input
              size="sm"
              type="number"
              inputMode="numeric"
              value={cashInput}
              onValueChange={onCashInputChange}
              placeholder={t('pos.cashReceived')}
              aria-label={t('pos.cashReceived')}
            />
            {total > 0 && cashInput.trim() !== '' && <div className="flex items-center justify-between gap-2 type-caption">
              <span className="text-text-2">{t('pos.changeDue')}</span>
              <span className={cashDiff < 0 ? 'type-label-sm text-fail-text data' : 'type-label-sm text-ok-text data'}>
                {cashDiff < 0
                  ? t('pos.cashShort', {amount: formatRupiah(Math.abs(cashDiff))})
                  : formatRupiah(cashDiff)}
              </span>
            </div>}
          </div>
        : <div className="flex flex-col gap-2">
            {payment === 'qris' && total > 0 && <div className="panel flex items-center gap-3 p-2.5">
              <div className="shrink-0 rounded-tag border border-line-faint bg-page p-1.5">
                <QrisCodeSvg payload={`${showroom}:${total}:${piecesCount}`} className="size-12"/>
              </div>
              <div className="min-w-0 flex-1">
                <p className="type-label-sm text-text-1">{t('pos.paymentQris')}</p>
                <p className="type-caption text-text-2 data">{formatRupiah(total)}</p>
              </div>
              <Button variant="secondary" size="sm" onClick={onOpenQris}>
                {t('pos.qrisExpand')}
              </Button>
            </div>}
            <Input
              size="sm"
              value={paymentRef}
              onValueChange={onPaymentRefChange}
              placeholder={t('pos.paymentRef')}
              aria-label={t('pos.paymentRef')}
            />
          </div>}

      <div className="flex flex-col gap-1 border-t border-line-faint pt-2">
        {discountAmount > 0 && <>
          <div className="flex items-center justify-between gap-2 type-caption text-text-2">
            <span>{t('pos.subtotal')}</span>
            <span className="data">{formatRupiah(subtotal)}</span>
          </div>
          <div className="flex items-center justify-between gap-2 type-caption text-ok-text">
            <span>{discountReason ? `${t('pos.discount')} (${discountReason})` : t('pos.discount')}</span>
            <span className="data">-{formatRupiah(discountAmount)}</span>
          </div>
        </>}
        <div className="flex items-baseline justify-between gap-2">
          <span className="type-label text-text-1">{t('pos.total')}</span>
          <span className="type-heading-sm text-text-1 data">{formatRupiah(total)}</span>
        </div>
      </div>

      <Button
        size="lg"
        className="w-full"
        disabled={!canSubmit}
        pending={submitting}
        pendingLabel={t('pos.charging')}
        onClick={onSubmitSale}
      >
        {t('pos.chargeTotal', {total: formatRupiah(total)})}
      </Button>
    </div>
  </div>;
}

export function RegisterView({
  showroom,
  demoAvailable = false,
  heldResetKey = 0,
  onSaleCreated,
  onPrintSale,
}: {
  showroom: ShowroomName;
  demoAvailable?: boolean;
  heldResetKey?: number;
  onSaleCreated: (sale: PosSale) => void;
  onPrintSale: (sale: PosSale) => void;
}) {
  const {t} = useLocale();
  const labels = useLabels();
  const {products, findProduct, refresh} = useCatalog();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Category | 'all'>('all');
  const [inStockOnly, setInStockOnly] = useState(true);
  const [ifwOnly, setIfwOnly] = useState(false);

  const [lines, setLines] = useState<SlipLine[]>([]);
  const [payment, setPayment] = useState<PosPaymentMethod>('cash');
  const [cashInput, setCashInput] = useState('');
  const [paymentRef, setPaymentRef] = useState('');

  const [discountType, setDiscountType] = useState<DiscountType>('none');
  const [discountValue, setDiscountValue] = useState(0);
  const [discountReason, setDiscountReason] = useState('');

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderNote, setOrderNote] = useState('');

  const [heldRev, setHeldRev] = useState(0);
  const heldOrders = useMemo(() => {
    void heldRev;
    void heldResetKey;
    return ensureDemoHeldOrders(showroom, demoAvailable);
  }, [showroom, demoAvailable, heldRev, heldResetKey]);
  const [mobileSlipOpen, setMobileSlipOpen] = useState(false);
  const [customerOpen, setCustomerOpen] = useState(false);
  const [discountOpen, setDiscountOpen] = useState(false);
  const [qrisOpen, setQrisOpen] = useState(false);
  const [holdDialogOpen, setHoldDialogOpen] = useState(false);
  const [heldSheetOpen, setHeldSheetOpen] = useState(false);
  const [sizePickProduct, setSizePickProduct] = useState<Product | null>(null);
  const [completedSale, setCompletedSale] = useState<PosSale | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Draft values inside dialogs
  const [draftCustomerName, setDraftCustomerName] = useState('');
  const [draftCustomerPhone, setDraftCustomerPhone] = useState('');
  const [draftNote, setDraftNote] = useState('');
  const [draftDiscType, setDraftDiscType] = useState<DiscountType>('amount');
  const [draftDiscInput, setDraftDiscInput] = useState('');
  const [draftDiscReason, setDraftDiscReason] = useState('');
  const [holdLabel, setHoldLabel] = useState('');

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      if (inStockOnly && totalStock(p) <= 0) return false;
      if (ifwOnly && !isIfwProduct(p)) return false;
      if (category !== 'all' && p.category !== category) return false;
      if (!query.trim()) return true;
      return p.id.toLowerCase().includes(query.trim().toLowerCase()) || matchesText(p, query);
    });
  }, [products, inStockOnly, ifwOnly, category, query]);

  const slipQtyOf = (productId: string, size: Size) =>
    lines.find(l => l.product.id === productId && l.size === size)?.quantity ?? 0;

  const addLine = (product: Product, size: Size) => {
    const avail = product.stock[size] ?? 0;
    const current = slipQtyOf(product.id, size);
    if (current >= avail) {
      toast.fail(t('product.stockLimit', {size, max: avail}));
      return;
    }
    setLines(prev => {
      const idx = prev.findIndex(l => l.product.id === product.id && l.size === size);
      if (idx >= 0) {
        return prev.map((l, i) => (i === idx ? {...l, quantity: l.quantity + 1} : l));
      }
      return [...prev, {product, size, quantity: 1}];
    });
  };

  const updateQty = (productId: string, size: Size, next: number | null) => {
    if (next === null) return;
    if (next <= 0) {
      setLines(prev => prev.filter(l => !(l.product.id === productId && l.size === size)));
      return;
    }
    setLines(prev => prev.map(l => {
      if (l.product.id !== productId || l.size !== size) return l;
      const max = l.product.stock[size] ?? l.quantity;
      return {...l, quantity: Math.min(max, next)};
    }));
  };

  const removeLine = (productId: string, size: Size) => {
    setLines(prev => prev.filter(l => !(l.product.id === productId && l.size === size)));
  };

  const clearSlip = () => {
    setLines([]);
    setDiscountType('none');
    setDiscountValue(0);
    setDiscountReason('');
    setCustomerName('');
    setCustomerPhone('');
    setOrderNote('');
    setCashInput('');
    setPaymentRef('');
  };

  const piecesCount = useMemo(() => lines.reduce((n, l) => n + l.quantity, 0), [lines]);
  const subtotal = useMemo(() => lines.reduce((n, l) => n + l.product.price * l.quantity, 0), [lines]);
  const discountAmount = useMemo(
    () => computeDiscount(subtotal, discountType, discountValue),
    [subtotal, discountType, discountValue],
  );
  const total = Math.max(0, subtotal - discountAmount);

  const parsedCash = Number(cashInput.replace(/[^\d]/g, '')) || 0;
  const cashReady = payment !== 'cash' || (cashInput.trim() === '' ? true : parsedCash >= total);
  const canSubmit = lines.length > 0 && cashReady && !submitting;

  const submitSale = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      const amountTendered = payment === 'cash' ? (cashInput.trim() === '' ? total : parsedCash) : undefined;
      const sale = await createPosSale({
        items: lines.map(l => ({productId: l.product.id, size: l.size, quantity: l.quantity})),
        payment,
        discountType,
        discountValue,
        discountReason,
        amountTendered,
        paymentRef,
        customerName,
        customerPhone,
        showroom,
        note: orderNote,
      });
      clearSlip();
      setQrisOpen(false);
      setMobileSlipOpen(false);
      setCompletedSale(sale);
      onSaleCreated(sale);
      void refresh();
    } catch (err) {
      toast.fail(err instanceof ApiError ? err.message : t('checkout.failure'));
      if (err instanceof ApiError && (err.status === 409 || err.status === 422)) {
        void refresh();
      }
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && canSubmit && !completedSale && !customerOpen && !discountOpen) {
        e.preventDefault();
        void submitSale();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const onSearchKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return;
    const exact = products.find(p => p.id.toLowerCase() === trimmed);
    const target = exact ?? (filteredProducts.length === 1 ? filteredProducts[0] : undefined);
    if (!target) return;
    const sizes = inStockSizes(target);
    if (!sizes.length) {
      toast.fail(t('pos.outOfStock'));
      return;
    }
    e.preventDefault();
    if (sizes.length === 1) {
      addLine(target, sizes[0]);
      setQuery('');
    } else {
      setSizePickProduct(target);
    }
  };

  const openCustomerModal = () => {
    setDraftCustomerName(customerName);
    setDraftCustomerPhone(customerPhone);
    setDraftNote(orderNote);
    setCustomerOpen(true);
  };

  const saveCustomerModal = () => {
    setCustomerName(draftCustomerName.trim());
    setCustomerPhone(draftCustomerPhone.trim());
    setOrderNote(draftNote.trim());
    setCustomerOpen(false);
  };

  const openDiscountModal = () => {
    setDraftDiscType(discountType === 'none' ? 'percent' : discountType);
    setDraftDiscInput(discountType === 'none' ? '' : String(discountValue));
    setDraftDiscReason(discountReason);
    setDiscountOpen(true);
  };

  const saveDiscountModal = () => {
    const num = Number(draftDiscInput) || 0;
    if (num <= 0) {
      setDiscountType('none');
      setDiscountValue(0);
      setDiscountReason('');
    } else {
      setDiscountType(draftDiscType);
      setDiscountValue(num);
      setDiscountReason(draftDiscReason.trim());
    }
    setDiscountOpen(false);
  };

  const clearDiscountModal = () => {
    setDiscountType('none');
    setDiscountValue(0);
    setDiscountReason('');
    setDiscountOpen(false);
  };

  const saveHold = () => {
    if (!lines.length) return;
    const label = holdLabel.trim() || customerName.trim() || `${lines.length} SKU`;
    saveHeldOrder({
      id: `HOLD-${Date.now().toString(36).toUpperCase()}`,
      createdAt: new Date().toISOString(),
      label,
      showroom,
      items: lines.map(l => ({productId: l.product.id, size: l.size, quantity: l.quantity})),
      discountType,
      discountValue,
      discountReason,
      customerName,
      customerPhone,
      note: orderNote,
    });
    setHeldRev(r => r + 1);
    setHoldLabel('');
    setHoldDialogOpen(false);
    clearSlip();
  };

  const resumeHeld = (held: HeldOrder) => {
    const restored: SlipLine[] = [];
    for (const item of held.items) {
      const p = findProduct(item.productId);
      if (!p) continue;
      const avail = p.stock[item.size] ?? 0;
      if (avail <= 0) continue;
      restored.push({product: p, size: item.size, quantity: Math.min(avail, item.quantity)});
    }
    setLines(restored);
    setDiscountType(held.discountType);
    setDiscountValue(held.discountValue);
    setDiscountReason(held.discountReason);
    setCustomerName(held.customerName);
    setCustomerPhone(held.customerPhone);
    setOrderNote(held.note);
    removeHeldOrder(held.id, showroom);
    setHeldRev(r => r + 1);
    setHeldSheetOpen(false);
  };

  const deleteHeld = (id: string) => {
    removeHeldOrder(id, showroom);
    setHeldRev(r => r + 1);
  };

  const slipProps: SlipProps = {
    showroom,
    lines,
    piecesCount,
    heldCount: heldOrders.length,
    subtotal,
    discountAmount,
    discountReason,
    total,
    customerName,
    payment,
    onPaymentChange: setPayment,
    cashInput,
    onCashInputChange: setCashInput,
    paymentRef,
    onPaymentRefChange: setPaymentRef,
    submitting,
    canSubmit,
    onUpdateQty: updateQty,
    onRemoveLine: removeLine,
    onClearSlip: clearSlip,
    onOpenHeld: () => setHeldSheetOpen(true),
    onOpenHold: () => {
      setHoldLabel(customerName);
      setHoldDialogOpen(true);
    },
    onOpenCustomer: openCustomerModal,
    onOpenDiscount: openDiscountModal,
    onOpenQris: () => setQrisOpen(true),
    onSubmitSale: () => void submitSale(),
  };

  return <div className="pos-workspace flex-1 pb-24 lg:pb-0">
    <section aria-label={t('pos.tabRegister')} className="flex min-w-0 flex-col gap-3 p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <Input
            mode="search"
            size="lg"
            shortcut="/"
            value={query}
            onValueChange={setQuery}
            onKeyDown={onSearchKeyDown}
            placeholder={t('pos.searchSku')}
            aria-label={t('pos.searchSku')}
          />
        </div>
        <div className="flex items-center gap-1.5">
          <Chip pressed={inStockOnly} onPressedChange={setInStockOnly}>{t('pos.filterInStock')}</Chip>
          <Chip pressed={ifwOnly} onPressedChange={setIfwOnly}>{t('pos.filterIfw')}</Chip>
        </div>
      </div>

      <ScrollArea orientation="horizontal" className="-mx-4" viewportClassName="px-4 py-1">
        <div className="w-max">
          <ChipGroup>
            <Chip pressed={category === 'all'} onPressedChange={() => setCategory('all')}>
              {t('pos.allCategories')}
            </Chip>
            {(Object.keys(categoryLabels) as Category[]).map(c => <Chip
              key={c}
              pressed={category === c}
              onPressedChange={() => setCategory(c)}
            >
              {labels.category[c]}
            </Chip>)}
          </ChipGroup>
        </div>
      </ScrollArea>

      {!filteredProducts.length
        ? <Empty reason="no-results">
            <EmptyHeader>
              <EmptyTitle>{t('catalog.emptyTitle')}</EmptyTitle>
              <EmptyDescription>{t('catalog.emptyText')}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        : <div className="pos-product-grid">
            {filteredProducts.map(p => {
              const sizes = sizeOrder.filter(s => (p.stock[s] ?? 0) > 0);
              return <article key={p.id} className="shell flex flex-col">
                <div className="panel flex flex-1 flex-col gap-2.5 p-2.5">
                  <div className="flex gap-2.5">
                    <div className="aspect-4/5 w-14 shrink-0 overflow-hidden rounded-tag bg-field">
                      <ProductThumb id={p.id} motif={p.name}/>
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="type-code-xs text-text-3">{p.id}</span>
                        {p.technique === 'tulis' && <Badge size="sm">{labels.technique.tulis}</Badge>}
                        {isIfwProduct(p) && <Badge variant="outline" size="sm">IFW</Badge>}
                      </div>
                      <h3 className="line-clamp-2 type-label-sm text-text-1">{p.name}</h3>
                      <p className="mt-auto type-label text-text-1 data">{formatRupiah(p.price)}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 border-t border-line-faint pt-2">
                    {sizes.length
                      ? sizes.map(s => {
                          const stock = p.stock[s] ?? 0;
                          const inSlip = slipQtyOf(p.id, s);
                          const remaining = stock - inSlip;
                          const label = inSlip > 0
                            ? `${s} x${inSlip}`
                            : stock <= 2 ? `${s} (${stock})` : s;
                          return <Button
                            key={s}
                            variant="secondary"
                            size="sm"
                            disabled={remaining <= 0}
                            onClick={() => addLine(p, s)}
                          >
                            {label}
                          </Button>;
                        })
                      : <Status status="fail" size="sm">{t('pos.outOfStock')}</Status>}
                  </div>
                </div>
              </article>;
            })}
          </div>}
    </section>

    <aside aria-label={t('pos.orderSlip')} className="pos-slip-panel hidden border-s border-line-faint bg-shell lg:flex">
      <OrderSlipBody {...slipProps}/>
    </aside>

    <div className="fixed inset-x-0 bottom-0 z-(--z-raised) flex items-center justify-between gap-3 border-t border-line bg-paper px-4 py-3 lg:hidden">
      <div className="min-w-0">
        <p className="type-caption text-text-2 data">{t('pos.piecesCount', {count: piecesCount})}</p>
        <p className="type-heading-sm text-text-1 data">{formatRupiah(total)}</p>
      </div>
      <Button size="default" onClick={() => setMobileSlipOpen(true)}>
        {t('pos.orderSlip')}
      </Button>
    </div>

    <Sheet open={mobileSlipOpen} onOpenChange={setMobileSlipOpen}>
      <SheetContent side="bottom">
        <SheetHeader>
          <SheetTitle>{t('pos.orderSlip')}</SheetTitle>
        </SheetHeader>
        <SheetBody className="p-0">
          <OrderSlipBody {...slipProps}/>
        </SheetBody>
      </SheetContent>
    </Sheet>

    <Dialog open={customerOpen} onOpenChange={setCustomerOpen}>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>{t('pos.customerDialogTitle')}</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <FieldGroup>
            <Field>
              <FieldLabel>{t('pos.customerName')}</FieldLabel>
              <Input
                value={draftCustomerName}
                onValueChange={setDraftCustomerName}
                placeholder={t('pos.walkInGuest')}
              />
            </Field>
            <Field>
              <FieldLabel>{t('pos.customerPhone')}</FieldLabel>
              <Input
                type="tel"
                value={draftCustomerPhone}
                onValueChange={setDraftCustomerPhone}
                placeholder="0812 3456 7890"
              />
            </Field>
            <Field>
              <FieldLabel>{t('pos.orderNote')}</FieldLabel>
              <Textarea rows={2} value={draftNote} onValueChange={setDraftNote}/>
            </Field>
          </FieldGroup>
        </DialogBody>
        <DialogFooter>
          <DialogClose>{t('pos.cancel')}</DialogClose>
          <DialogAction onAction={saveCustomerModal}>{t('pos.apply')}</DialogAction>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog open={discountOpen} onOpenChange={setDiscountOpen}>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>{t('pos.discountDialogTitle')}</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <FieldGroup>
            <SegmentedControl
              fill
              size="sm"
              value={draftDiscType === 'none' ? 'percent' : draftDiscType}
              onValueChange={v => setDraftDiscType(v as DiscountType)}
              aria-label={t('pos.discountDialogTitle')}
            >
              <SegmentedControlItem value="percent">{t('pos.discountPercent')}</SegmentedControlItem>
              <SegmentedControlItem value="amount">{t('pos.discountAmount')}</SegmentedControlItem>
            </SegmentedControl>
            {draftDiscType === 'percent' && <div className="flex flex-wrap gap-1.5">
              {[5, 10, 15, 20].map(pct => <Chip
                key={pct}
                pressed={draftDiscInput === String(pct)}
                onPressedChange={() => setDraftDiscInput(String(pct))}
              >
                {pct}%
              </Chip>)}
            </div>}
            <Field>
              <FieldLabel>{t('pos.discountValue')}</FieldLabel>
              <Input
                type="number"
                inputMode="numeric"
                value={draftDiscInput}
                onValueChange={setDraftDiscInput}
                placeholder={draftDiscType === 'percent' ? '10' : '100000'}
              />
            </Field>
            <Field>
              <FieldLabel>{t('pos.discountReason')}</FieldLabel>
              <Input value={draftDiscReason} onValueChange={setDraftDiscReason}/>
            </Field>
          </FieldGroup>
        </DialogBody>
        <DialogFooter>
          <Button variant="secondary" size="sm" onClick={clearDiscountModal}>{t('pos.clearDiscount')}</Button>
          <DialogAction onAction={saveDiscountModal}>{t('pos.apply')}</DialogAction>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog open={holdDialogOpen} onOpenChange={setHoldDialogOpen}>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>{t('pos.holdDialogTitle')}</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <Field>
            <FieldLabel>{t('pos.holdLabel')}</FieldLabel>
            <Input
              value={holdLabel}
              onValueChange={setHoldLabel}
              placeholder={customerName || t('pos.walkInGuest')}
            />
          </Field>
        </DialogBody>
        <DialogFooter>
          <DialogClose>{t('pos.cancel')}</DialogClose>
          <DialogAction onAction={saveHold}>{t('pos.holdSave')}</DialogAction>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Sheet open={heldSheetOpen} onOpenChange={setHeldSheetOpen}>
      <SheetContent side="end">
        <SheetHeader>
          <SheetTitle>{t('pos.heldSheetTitle')}</SheetTitle>
        </SheetHeader>
        <SheetBody>
          {!heldOrders.length
            ? <Empty variant="plain">
                <EmptyHeader>
                  <EmptyTitle icon={Bookmark}>{t('pos.heldEmpty')}</EmptyTitle>
                </EmptyHeader>
              </Empty>
            : <ItemGroup>
                {heldOrders.map(h => <Item key={h.id}>
                  <ItemContent>
                    <ItemTitle>{h.label}</ItemTitle>
                    <ItemDescription>
                      {t('pos.piecesCount', {count: h.items.reduce((n, i) => n + i.quantity, 0)})}
                    </ItemDescription>
                  </ItemContent>
                  <ItemActions>
                    <Button variant="secondary" size="sm" onClick={() => resumeHeld(h)}>
                      {t('pos.resumeOrder')}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t('pos.deleteHeld')}
                      onClick={() => deleteHeld(h.id)}
                    >
                      <Icon icon={TrashCan}/>
                    </Button>
                  </ItemActions>
                </Item>)}
              </ItemGroup>}
        </SheetBody>
      </SheetContent>
    </Sheet>

    <Dialog open={Boolean(sizePickProduct)} onOpenChange={o => { if (!o) setSizePickProduct(null); }}>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>{sizePickProduct?.name ?? t('pos.chooseSizeTitle')}</DialogTitle>
        </DialogHeader>
        <DialogBody>
          {sizePickProduct && <div className="flex flex-wrap gap-2">
            {inStockSizes(sizePickProduct).map(size => {
              const stock = sizePickProduct.stock[size] ?? 0;
              const remaining = stock - slipQtyOf(sizePickProduct.id, size);
              return <Button
                key={size}
                variant="secondary"
                disabled={remaining <= 0}
                onClick={() => {
                  addLine(sizePickProduct, size);
                  setSizePickProduct(null);
                  setQuery('');
                }}
              >
                {size} ({remaining})
              </Button>;
            })}
          </div>}
        </DialogBody>
        <DialogFooter>
          <DialogClose>{t('pos.close')}</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog open={qrisOpen} onOpenChange={setQrisOpen}>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>{t('pos.qrisPreviewTitle')}</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <div className="panel flex flex-col items-center gap-3 p-4 text-center">
            <p className="type-label text-text-1">{t('brand')}</p>
            <p className="type-caption text-text-2">{showroom}</p>
            <div className="rounded-panel border border-line-faint bg-page p-3">
              <QrisCodeSvg payload={`${showroom}:${total}:${piecesCount}`} className="size-44"/>
            </div>
            <p className="type-heading text-text-1 data">{formatRupiah(total)}</p>
          </div>
          <Field>
            <FieldLabel>{t('pos.paymentRef')}</FieldLabel>
            <Input
              size="sm"
              value={paymentRef}
              onValueChange={setPaymentRef}
              placeholder="QR-904812"
            />
          </Field>
        </DialogBody>
        <DialogFooter>
          <DialogClose>{t('pos.cancel')}</DialogClose>
          <DialogAction
            disabled={!canSubmit}
            pending={submitting}
            pendingLabel={t('pos.charging')}
            onAction={submitSale}
          >
            {t('pos.qrisConfirm')}
          </DialogAction>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog open={Boolean(completedSale)} onOpenChange={o => { if (!o) setCompletedSale(null); }}>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>{completedSale ? t('pos.receiptTitle', {id: completedSale.id}) : ''}</DialogTitle>
        </DialogHeader>
        <DialogBody>
          {completedSale && <ReceiptView sale={completedSale}/>}
        </DialogBody>
        <DialogFooter
          meta={completedSale ? <CopyButton value={completedSale.id} label={t('pos.copyReceiptId')}/> : undefined}
        >
          {completedSale && <>
            <Button variant="secondary" size="sm" onClick={() => onPrintSale(completedSale)}>
              <Icon icon={Printer}/>
              {t('pos.printReceipt')}
            </Button>
            <Button
              render={<a href={posReceiptWhatsappUrl(completedSale)} target="_blank" rel="noreferrer"/>}
              nativeButton={false}
              variant="secondary"
              size="sm"
            >
              <Icon icon={WhatsApp}/>
              {t('pos.sendWhatsapp')}
            </Button>
          </>}
          <DialogAction>{t('pos.newSale')}</DialogAction>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>;
}
