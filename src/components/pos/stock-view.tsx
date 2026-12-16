import {useEffect, useMemo, useState} from 'react';
import type {StockAdjustment} from '@shared/pos';
import {Icon, Package, Time} from '@/components/glaze/icon';
import {Badge} from '@/components/glaze/ui/badge';
import {Button} from '@/components/glaze/ui/button';
import {Chip, ChipGroup} from '@/components/glaze/ui/chip';
import {Empty, EmptyHeader, EmptyTitle} from '@/components/glaze/ui/empty-state';
import {Field, FieldLabel} from '@/components/glaze/ui/field';
import {Input} from '@/components/glaze/ui/input';
import {Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemLink, ItemMedia, ItemMeta, ItemTitle} from '@/components/glaze/ui/item';
import {NumberInput} from '@/components/glaze/ui/number-input';
import {SegmentedControl, SegmentedControlItem} from '@/components/glaze/ui/segmented-control';
import {Sheet, SheetAction, SheetBody, SheetClose, SheetContent, SheetFooter, SheetHeader, SheetTitle} from '@/components/glaze/ui/sheet';
import {Status} from '@/components/glaze/ui/status';
import {toast} from '@/components/glaze/ui/toast';
import {ProductThumb} from '@/components/shop/product-image';
import {matchesText, sizeOrder, totalStock, type Product, type Size} from '@/data/products';
import {ApiError} from '@/lib/api';
import {useCatalog} from '@/lib/catalog';
import {formatRupiah} from '@/lib/format';
import {useLocale} from '@/lib/i18n/locale-context';
import {useLabels} from '@/lib/i18n/use-labels';
import {adjustProductStock, listStockAdjustments} from '@/lib/pos-api';

type StockFilter = 'all' | 'low' | 'empty';

function initialStockDraft(product: Product): Partial<Record<Size, number>> {
  const initial: Partial<Record<Size, number>> = {};
  const productSizes = sizeOrder.filter(s => s in product.stock);
  const list = productSizes.length ? productSizes : (['All size'] as Size[]);
  for (const s of list) initial[s] = product.stock[s] ?? 0;
  return initial;
}

export function StockView({
  initialProductId,
  onInitialProductConsumed,
  onCatalogMutated,
}: {
  initialProductId: string | null;
  onInitialProductConsumed: () => void;
  onCatalogMutated: () => void;
}) {
  const {t, locale} = useLocale();
  const labels = useLabels();
  const {products, findProduct, refresh} = useCatalog();

  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<StockFilter>('all');
  const [editing, setEditing] = useState<Product | null>(() => (initialProductId ? findProduct(initialProductId) ?? null : null));
  const [draftStock, setDraftStock] = useState<Partial<Record<Size, number>>>(() => {
    const found = initialProductId ? findProduct(initialProductId) : undefined;
    return found ? initialStockDraft(found) : {};
  });
  const [reason, setReason] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [history, setHistory] = useState<StockAdjustment[]>([]);

  const openEditor = (product: Product) => {
    setDraftStock(initialStockDraft(product));
    setReason('');
    setEditing(product);
  };

  useEffect(() => {
    if (!historyOpen) return;
    let active = true;
    listStockAdjustments()
      .then(res => { if (active) setHistory(res.items); })
      .catch(() => {});
    return () => { active = false; };
  }, [historyOpen]);

  const rows = useMemo(() => {
    return products.filter(p => {
      const total = totalStock(p);
      if (filter === 'empty' && total > 0) return false;
      if (filter === 'low' && (total === 0 || (total > 3 && !Object.values(p.stock).some(v => (v ?? 0) <= 1)))) {
        return false;
      }
      if (!q.trim()) return true;
      return p.id.toLowerCase().includes(q.trim().toLowerCase()) || matchesText(p, q);
    });
  }, [products, filter, q]);

  const editableSizes = useMemo(() => {
    if (!editing) return [];
    const list = sizeOrder.filter(s => s in draftStock);
    return list.length ? list : (Object.keys(draftStock) as Size[]);
  }, [editing, draftStock]);

  const changedSizes = useMemo(() => {
    if (!editing) return [];
    return editableSizes.filter(s => (draftStock[s] ?? 0) !== (editing.stock[s] ?? 0));
  }, [editing, editableSizes, draftStock]);

  const presets = [
    t('pos.presetArtisan'),
    t('pos.presetOpname'),
    t('pos.presetTransfer'),
    t('pos.presetReturn'),
  ];

  const handleSave = async () => {
    if (!editing || !changedSizes.length || reason.trim().length < 2) return;
    try {
      for (const size of changedSizes) {
        await adjustProductStock(editing.id, {
          size,
          quantity: draftStock[size] ?? 0,
          reason: reason.trim(),
        });
      }
      await refresh();
      onCatalogMutated();
      toast.success(t('pos.stockSaved', {name: editing.name}));
      setEditing(null);
      onInitialProductConsumed();
    } catch (err) {
      toast.fail(err instanceof ApiError ? err.message : 'Gagal memperbarui stok.');
      throw err;
    }
  };

  return <div className="mx-auto flex w-full max-w-288 flex-col gap-4 p-4">
    <div className="flex flex-col gap-2 md:flex-row md:items-center">
      <div className="min-w-0 flex-1">
        <Input
          mode="search"
          value={q}
          onValueChange={setQ}
          placeholder={t('pos.searchStock')}
          aria-label={t('pos.searchStock')}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <SegmentedControl
          size="sm"
          value={filter}
          onValueChange={v => setFilter(v as StockFilter)}
          aria-label={t('pos.tabStock')}
        >
          <SegmentedControlItem value="all">{t('pos.stockAll')}</SegmentedControlItem>
          <SegmentedControlItem value="low">{t('pos.stockLow')}</SegmentedControlItem>
          <SegmentedControlItem value="empty">{t('pos.stockEmpty')}</SegmentedControlItem>
        </SegmentedControl>
        <Button variant="secondary" size="sm" onClick={() => setHistoryOpen(true)}>
          <Icon icon={Time}/>
          {t('pos.stockHistory')}
        </Button>
      </div>
    </div>

    {!rows.length
      ? <Empty reason="no-results">
          <EmptyHeader>
            <EmptyTitle icon={Package}>{t('catalog.emptyTitle')}</EmptyTitle>
          </EmptyHeader>
        </Empty>
      : <ItemGroup>
          {rows.map(p => {
            const total = totalStock(p);
            const hasLow = total > 0 && (total <= 3 || Object.values(p.stock).some(v => (v ?? 0) <= 1));
            const sizes = sizeOrder.filter(s => s in p.stock);
            return <Item key={p.id}>
              <ItemMedia variant="image">
                <ProductThumb id={p.id} motif={p.name}/>
              </ItemMedia>
              <ItemContent>
                <ItemTitle>
                  <ItemLink
                    href={`#stock-${p.id}`}
                    onClick={e => {
                      e.preventDefault();
                      openEditor(p);
                    }}
                  >
                    {p.name}
                  </ItemLink>
                  <span className="type-code-xs text-text-3">{p.id}</span>
                </ItemTitle>
                <ItemDescription>
                  {labels.category[p.category]} · {formatRupiah(p.price)}
                </ItemDescription>
                <div className="flex flex-wrap gap-1 pt-1">
                  {sizes.map(s => {
                    const qty = p.stock[s] ?? 0;
                    return <Badge
                      key={s}
                      size="sm"
                      variant={qty === 0 ? 'fail' : qty === 1 ? 'warn' : 'neutral'}
                    >
                      {s}: {qty}
                    </Badge>;
                  })}
                </div>
              </ItemContent>
              <ItemMeta>
                <Status size="sm" status={total === 0 ? 'fail' : hasLow ? 'warn' : 'ok'}>
                  {t('pos.piecesCount', {count: total})}
                </Status>
              </ItemMeta>
              <ItemActions>
                <Button variant="secondary" size="sm" onClick={() => openEditor(p)}>
                  {t('pos.adjustStock')}
                </Button>
              </ItemActions>
            </Item>;
          })}
        </ItemGroup>}

    <Sheet open={Boolean(editing)} onOpenChange={o => { if (!o) { setEditing(null); onInitialProductConsumed(); } }}>
      <SheetContent side="end">
        <SheetHeader>
          <SheetTitle>{editing ? editing.name : t('pos.adjustStock')}</SheetTitle>
        </SheetHeader>
        <SheetBody className="flex flex-col gap-5">
          {editing && <>
            <div className="flex items-center gap-2">
              <span className="type-code-sm text-text-2">{editing.id}</span>
              <span className="type-body-sm text-text-2 data">{formatRupiah(editing.price)}</span>
            </div>

            <ItemGroup>
              {editableSizes.map(size => {
                const val = draftStock[size] ?? 0;
                const prev = editing.stock[size] ?? 0;
                return <Item key={size}>
                  <ItemContent>
                    <ItemTitle>
                      <span>{size}</span>
                      {val !== prev && <Badge size="sm" variant={val > prev ? 'ok' : 'warn'}>
                        {prev} to {val}
                      </Badge>}
                    </ItemTitle>
                  </ItemContent>
                  <ItemActions>
                    <div className="w-28">
                      <NumberInput
                        size="sm"
                        min={0}
                        max={999}
                        value={val}
                        onValueChange={v => {
                          if (v !== null) setDraftStock(d => ({...d, [size]: v}));
                        }}
                        aria-label={size}
                      />
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setDraftStock(d => ({...d, [size]: Math.min(999, (d[size] ?? 0) + 1)}))}
                    >
                      +1
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setDraftStock(d => ({...d, [size]: Math.min(999, (d[size] ?? 0) + 5)}))}
                    >
                      +5
                    </Button>
                  </ItemActions>
                </Item>;
              })}
            </ItemGroup>

            <div className="flex flex-col gap-3">
              <ChipGroup>
                {presets.map(p => <Chip
                  key={p}
                  pressed={reason === p}
                  onPressedChange={() => setReason(p)}
                >
                  {p}
                </Chip>)}
              </ChipGroup>
              <Field>
                <FieldLabel>{t('pos.stockReason')}</FieldLabel>
                <Input
                  value={reason}
                  onValueChange={setReason}
                  placeholder={t('pos.stockReason')}
                />
              </Field>
            </div>
          </>}
        </SheetBody>
        <SheetFooter>
          <SheetClose>{t('pos.cancel')}</SheetClose>
          <SheetAction
            disabled={!changedSizes.length || reason.trim().length < 2}
            onAction={handleSave}
          >
            {t('pos.saveStock')}
          </SheetAction>
        </SheetFooter>
      </SheetContent>
    </Sheet>

    <Sheet open={historyOpen} onOpenChange={setHistoryOpen}>
      <SheetContent side="end">
        <SheetHeader>
          <SheetTitle>{t('pos.stockHistoryTitle')}</SheetTitle>
        </SheetHeader>
        <SheetBody>
          {!history.length
            ? <Empty variant="plain">
                <EmptyHeader>
                  <EmptyTitle icon={Time}>{t('pos.stockHistoryEmpty')}</EmptyTitle>
                </EmptyHeader>
              </Empty>
            : <ItemGroup>
                {history.map(item => <Item key={item.id}>
                  <ItemContent>
                    <ItemTitle>
                      <span>{item.productName}</span>
                      <Badge size="sm">{item.size}</Badge>
                    </ItemTitle>
                    <ItemDescription>
                      {item.reason} · {item.actorName}
                    </ItemDescription>
                  </ItemContent>
                  <ItemMeta className="data">
                    {new Date(item.createdAt).toLocaleString(locale === 'en' ? 'en-US' : 'id-ID', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </ItemMeta>
                  <ItemActions>
                    <Badge size="sm" variant={item.delta >= 0 ? 'ok' : 'warn'}>
                      {item.delta >= 0 ? `+${item.delta}` : item.delta} ({item.quantity})
                    </Badge>
                  </ItemActions>
                </Item>)}
              </ItemGroup>}
        </SheetBody>
      </SheetContent>
    </Sheet>
  </div>;
}
