import {useEffect, useState} from 'react';
import type {PosRange, PosSale} from '@shared/pos';
import {Ban, Icon, Printer, Receipt, WhatsApp} from '@/components/glaze/icon';
import {Alert, AlertDescription} from '@/components/glaze/ui/alert';
import {Badge} from '@/components/glaze/ui/badge';
import {Button} from '@/components/glaze/ui/button';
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
import {Empty, EmptyHeader, EmptyTitle} from '@/components/glaze/ui/empty-state';
import {Field, FieldLabel} from '@/components/glaze/ui/field';
import {Input} from '@/components/glaze/ui/input';
import {Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemLink, ItemMeta, ItemTitle} from '@/components/glaze/ui/item';
import {SegmentedControl, SegmentedControlItem} from '@/components/glaze/ui/segmented-control';
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from '@/components/glaze/ui/select';
import {Sheet, SheetBody, SheetContent, SheetFooter, SheetHeader, SheetTitle} from '@/components/glaze/ui/sheet';
import {Status} from '@/components/glaze/ui/status';
import {toast} from '@/components/glaze/ui/toast';
import {ApiError} from '@/lib/api';
import {formatRupiah} from '@/lib/format';
import {useLocale} from '@/lib/i18n/locale-context';
import {completeOnlineOrder, listPosSales, voidPosSale} from '@/lib/pos-api';
import {ReceiptView} from './receipt-view';
import {paymentMethodLabel, posReceiptWhatsappUrl} from '@/lib/pos-receipt';

export function TransactionsView({
  showroom,
  refreshSignal,
  onCatalogMutated,
  onPrintSale,
}: {
  showroom: string;
  refreshSignal: number;
  onCatalogMutated: () => void;
  onPrintSale: (sale: PosSale) => void;
}) {
  const {t, locale} = useLocale();
  const [sales, setSales] = useState<PosSale[]>([]);
  const [q, setQ] = useState('');
  const [channel, setChannel] = useState<'all' | 'pos' | 'online'>('all');
  const [status, setStatus] = useState<'all' | 'paid' | 'test' | 'void'>('all');
  const [range, setRange] = useState<PosRange>('all');
  const [selectedSale, setSelectedSale] = useState<PosSale | null>(null);
  const [voidTarget, setVoidTarget] = useState<PosSale | null>(null);
  const [voidReason, setVoidReason] = useState('');
  const [actionPending, setActionPending] = useState(false);

  useEffect(() => {
    let active = true;
    listPosSales({channel, status, range, q, showroom})
      .then(res => { if (active) setSales(res.items); })
      .catch(() => {});
    return () => { active = false; };
  }, [channel, status, range, q, showroom, refreshSignal]);

  const rangeItems = [
    {value: 'today', label: t('pos.rangeToday')},
    {value: '7d', label: t('pos.range7d')},
    {value: '30d', label: t('pos.range30d')},
    {value: 'all', label: t('pos.rangeAll')},
  ];
  const statusItems = [
    {value: 'all', label: t('pos.channelAll')},
    {value: 'paid', label: t('pos.statusPaid')},
    {value: 'test', label: t('pos.statusTest')},
    {value: 'void', label: t('pos.statusVoid')},
  ];

  const handleCompleteOnline = async (sale: PosSale) => {
    setActionPending(true);
    try {
      const updated = await completeOnlineOrder(sale.id);
      setSales(prev => prev.map(s => (s.id === updated.id ? updated : s)));
      setSelectedSale(updated);
      onCatalogMutated();
      toast.success(t('pos.saleCompleted'));
    } catch (err) {
      toast.fail(err instanceof ApiError ? err.message : 'Gagal memperbarui status.');
    } finally {
      setActionPending(false);
    }
  };

  const handleVoidConfirm = async () => {
    if (!voidTarget || voidReason.trim().length < 3) return;
    const updated = await voidPosSale(voidTarget.id, voidReason.trim());
    setSales(prev => prev.map(s => (s.id === updated.id ? updated : s)));
    setSelectedSale(updated);
    setVoidTarget(null);
    setVoidReason('');
    onCatalogMutated();
    toast.success(t('pos.saleVoided', {id: updated.id}));
  };

  return <div className="mx-auto flex w-full max-w-288 flex-col gap-4 p-4">
    <div className="flex flex-col gap-2 md:flex-row md:items-center">
      <div className="min-w-0 flex-1">
        <Input
          mode="search"
          value={q}
          onValueChange={setQ}
          placeholder={t('pos.searchSales')}
          aria-label={t('pos.searchSales')}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <SegmentedControl
          size="sm"
          value={channel}
          onValueChange={v => setChannel(v as 'all' | 'pos' | 'online')}
          aria-label={t('pos.tabTransactions')}
        >
          <SegmentedControlItem value="all">{t('pos.channelAll')}</SegmentedControlItem>
          <SegmentedControlItem value="pos">{t('pos.channelPos')}</SegmentedControlItem>
          <SegmentedControlItem value="online">{t('pos.channelOnline')}</SegmentedControlItem>
        </SegmentedControl>
        <div className="w-32">
          <Select size="sm" items={statusItems} value={status} onValueChange={v => v && setStatus(v as 'all' | 'paid' | 'test' | 'void')}>
            <SelectTrigger size="sm" aria-label={t('pos.statusPaid')}><SelectValue/></SelectTrigger>
            <SelectContent>
              {statusItems.map(i => <SelectItem key={i.value} value={i.value}>{i.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="w-32">
          <Select size="sm" items={rangeItems} value={range} onValueChange={v => v && setRange(v as PosRange)}>
            <SelectTrigger size="sm" aria-label={t('pos.rangeToday')}><SelectValue/></SelectTrigger>
            <SelectContent>
              {rangeItems.map(i => <SelectItem key={i.value} value={i.value}>{i.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>

    {!sales.length
      ? <Empty>
          <EmptyHeader>
            <EmptyTitle icon={Receipt}>{t('pos.noSales')}</EmptyTitle>
          </EmptyHeader>
        </Empty>
      : <ItemGroup>
          {sales.map(sale => {
            const count = sale.items.reduce((n, i) => n + i.quantity, 0);
            const customer = sale.customer.name === 'Tamu showroom' ? t('pos.walkInGuest') : sale.customer.name;
            const timeText = new Date(sale.createdAt).toLocaleString(locale === 'en' ? 'en-US' : 'id-ID', {
              day: '2-digit',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            });
            return <Item key={sale.id}>
              <ItemContent>
                <ItemTitle>
                  <ItemLink
                    href={`#sale-${sale.id}`}
                    className="type-code-sm text-text-1"
                    onClick={e => {
                      e.preventDefault();
                      setSelectedSale(sale);
                    }}
                  >
                    {sale.id}
                  </ItemLink>
                  <Badge size="sm" variant={sale.channel === 'pos' ? 'neutral' : 'outline'}>
                    {sale.channel === 'pos' ? t('pos.channelPos') : t('pos.channelOnline')}
                  </Badge>
                  <Status
                    size="sm"
                    status={sale.status === 'paid' ? 'ok' : sale.status === 'test' ? 'waiting' : 'fail'}
                  >
                    {sale.status === 'paid'
                      ? t('pos.statusPaid')
                      : sale.status === 'test'
                        ? t('pos.statusTest')
                        : t('pos.statusVoid')}
                  </Status>
                </ItemTitle>
                <ItemDescription>
                  {[
                    customer,
                    t('pos.piecesCount', {count}),
                    paymentMethodLabel(sale.payment, t),
                    sale.showroom,
                  ].filter(Boolean).join(' · ')}
                </ItemDescription>
              </ItemContent>
              <ItemMeta className="data">{timeText}</ItemMeta>
              <ItemActions>
                <span className="type-label text-text-1 data">{formatRupiah(sale.total)}</span>
              </ItemActions>
            </Item>;
          })}
        </ItemGroup>}

    <Sheet open={Boolean(selectedSale)} onOpenChange={o => { if (!o) setSelectedSale(null); }}>
      <SheetContent side="end">
        <SheetHeader>
          <SheetTitle>{selectedSale ? selectedSale.id : ''}</SheetTitle>
        </SheetHeader>
        <SheetBody>
          {selectedSale && <ReceiptView sale={selectedSale}/>}
        </SheetBody>
        <SheetFooter
          meta={selectedSale ? <CopyButton value={selectedSale.id} label={t('pos.copyReceiptId')}/> : undefined}
        >
          {selectedSale && <>
            <Button variant="secondary" size="sm" onClick={() => onPrintSale(selectedSale)}>
              <Icon icon={Printer}/>
              {t('pos.printReceipt')}
            </Button>
            <Button
              render={<a href={posReceiptWhatsappUrl(selectedSale)} target="_blank" rel="noreferrer"/>}
              nativeButton={false}
              variant="secondary"
              size="sm"
            >
              <Icon icon={WhatsApp}/>
              {t('pos.sendWhatsapp')}
            </Button>
            {selectedSale.status === 'test' ? <>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setVoidTarget(selectedSale);
                  setVoidReason('');
                }}
              >
                <Icon icon={Ban}/>
                {t('pos.voidSale')}
              </Button>
              <Button
                size="sm"
                pending={actionPending}
                onClick={() => void handleCompleteOnline(selectedSale)}
              >
                {t('pos.markPaid')}
              </Button>
            </> : selectedSale.status === 'paid' ? <Button
              variant="destructive"
              size="sm"
              onClick={() => {
                setVoidTarget(selectedSale);
                setVoidReason('');
              }}
            >
              <Icon icon={Ban}/>
              {t('pos.voidSale')}
            </Button> : null}
          </>}
        </SheetFooter>
      </SheetContent>
    </Sheet>

    <Dialog role="alertdialog" open={Boolean(voidTarget)} onOpenChange={o => { if (!o) setVoidTarget(null); }}>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>{voidTarget ? t('pos.voidTitle', {id: voidTarget.id}) : ''}</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <Alert status="warn">
            <AlertDescription>{t('pos.voidWarning')}</AlertDescription>
          </Alert>
          <Field>
            <FieldLabel>{t('pos.voidReason')}</FieldLabel>
            <Input
              value={voidReason}
              onValueChange={setVoidReason}
              placeholder={t('pos.voidReason')}
            />
          </Field>
        </DialogBody>
        <DialogFooter>
          <DialogClose>{t('pos.cancel')}</DialogClose>
          <DialogAction
            variant="destructive"
            disabled={voidReason.trim().length < 3}
            onAction={handleVoidConfirm}
          >
            {t('pos.voidConfirm')}
          </DialogAction>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>;
}
