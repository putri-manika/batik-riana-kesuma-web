import {useEffect, useState, type CSSProperties} from 'react';
import {SHOWROOMS, type OrderPaymentMethod, type PosRange, type PosSummary, type PosUser} from '@shared/pos';
import {Icon, Printer, TrendingUp} from '@/components/glaze/icon';
import {Badge} from '@/components/glaze/ui/badge';
import {Button} from '@/components/glaze/ui/button';
import {DataList, DataListItem, DataListLabel, DataListValue} from '@/components/glaze/ui/data-list';
import {Empty, EmptyHeader, EmptyTitle} from '@/components/glaze/ui/empty-state';
import {Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle} from '@/components/glaze/ui/item';
import {SegmentedControl, SegmentedControlItem} from '@/components/glaze/ui/segmented-control';
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from '@/components/glaze/ui/select';
import {Status} from '@/components/glaze/ui/status';
import {ProductThumb} from '@/components/shop/product-image';
import {formatRupiah} from '@/lib/format';
import {useLocale} from '@/lib/i18n/locale-context';
import {cn} from '@/lib/glaze/utils';
import {getPosSummary} from '@/lib/pos-api';
import {paymentMethodLabel} from '@/lib/pos-receipt';

const paymentBarTone: Record<OrderPaymentMethod, string> = {
  cash: 'bg-ink',
  qris: 'bg-ok',
  card: 'bg-warn',
  transfer: 'bg-text-2',
  cod: 'bg-text-3',
};

export function SummaryView({
  user,
  refreshSignal,
  onJumpToStock,
  onPrintSummary,
}: {
  user: PosUser;
  refreshSignal: number;
  onJumpToStock: (productId: string) => void;
  onPrintSummary: (summary: PosSummary) => void;
}) {
  const {t} = useLocale();
  const [range, setRange] = useState<PosRange>('today');
  const [showroom, setShowroom] = useState<string>(user.role === 'owner' ? 'all' : user.showroom);
  const [summary, setSummary] = useState<PosSummary | null>(null);

  useEffect(() => {
    let active = true;
    getPosSummary({range, showroom})
      .then(s => { if (active) setSummary(s); })
      .catch(() => {});
    return () => { active = false; };
  }, [range, showroom, refreshSignal]);

  const showroomItems = [
    {value: 'all', label: t('pos.allShowrooms')},
    ...SHOWROOMS.map(s => ({value: s, label: s})),
  ];

  return <div className="mx-auto flex w-full max-w-288 flex-col gap-8 p-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <SegmentedControl
        size="sm"
        value={range}
        onValueChange={v => setRange(v as PosRange)}
        aria-label={t('pos.tabSummary')}
      >
        <SegmentedControlItem value="today">{t('pos.rangeToday')}</SegmentedControlItem>
        <SegmentedControlItem value="7d">{t('pos.range7d')}</SegmentedControlItem>
        <SegmentedControlItem value="30d">{t('pos.range30d')}</SegmentedControlItem>
        <SegmentedControlItem value="all">{t('pos.rangeAll')}</SegmentedControlItem>
      </SegmentedControl>

      <div className="flex items-center gap-2">
        {user.role === 'owner' && <div className="w-52">
          <Select size="sm" items={showroomItems} value={showroom} onValueChange={v => v && setShowroom(v)}>
            <SelectTrigger size="sm" aria-label={t('pos.showroom')}><SelectValue/></SelectTrigger>
            <SelectContent>
              {showroomItems.map(i => <SelectItem key={i.value} value={i.value}>{i.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>}
        <Button
          variant="secondary"
          size="sm"
          disabled={!summary}
          onClick={() => summary && onPrintSummary(summary)}
        >
          <Icon icon={Printer}/>
          {t('pos.printSummary')}
        </Button>
      </div>
    </div>

    {summary && <>
      <section aria-labelledby="pos-net-revenue" className="border-b border-line-faint pb-6">
        <p id="pos-net-revenue" className="type-body-sm text-text-2">{t('pos.netRevenue')}</p>
        <p className="mt-1 type-display text-text-1 data">{formatRupiah(summary.netRevenue)}</p>
        <div className="mt-6 flex flex-wrap gap-x-8 gap-y-4">
          <div>
            <p className="type-caption text-text-2">{t('pos.paidSales')}</p>
            <p className="type-heading-sm text-text-1 data">{summary.paidCount}</p>
          </div>
          <div>
            <p className="type-caption text-text-2">{t('pos.piecesSold')}</p>
            <p className="type-heading-sm text-text-1 data">{summary.piecesSold}</p>
          </div>
          <div>
            <p className="type-caption text-text-2">{t('pos.avgTicket')}</p>
            <p className="type-heading-sm text-text-1 data">{formatRupiah(summary.averageTicket)}</p>
          </div>
          <div>
            <p className="type-caption text-text-2">{t('pos.discount')}</p>
            <p className="type-heading-sm text-text-1 data">{formatRupiah(summary.discountTotal)}</p>
          </div>
          <div>
            <p className="type-caption text-text-2">{t('pos.voidedCount')}</p>
            <p className="type-heading-sm text-text-1 data">{summary.voidCount}</p>
          </div>
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        <section aria-labelledby="pos-pay-breakdown" className="flex flex-col gap-4">
          <h2 id="pos-pay-breakdown" className="type-heading-sm text-text-1">{t('pos.paymentBreakdown')}</h2>
          <div className="panel flex items-baseline justify-between gap-4 p-4">
            <span className="type-label text-text-1">{t('pos.cashDrawer')}</span>
            <span className="type-heading-sm text-text-1 data">{formatRupiah(summary.cashDrawerTotal)}</span>
          </div>
          <div className="flex h-3 w-full overflow-hidden rounded-pill bg-field">
            {summary.byPayment.map(row => {
              const pct = summary.netRevenue > 0 ? Math.round((row.total / summary.netRevenue) * 100) : 0;
              if (pct <= 0) return null;
              return <div
                key={row.payment}
                className={cn('h-full pos-bar-seg', paymentBarTone[row.payment])}
                style={{'--bar-pct': `${pct}%`} as CSSProperties}
              />;
            })}
          </div>
          <DataList>
            {summary.byPayment.map(row => <DataListItem key={row.payment}>
              <DataListLabel>{paymentMethodLabel(row.payment, t)} ({row.count})</DataListLabel>
              <DataListValue>{formatRupiah(row.total)}</DataListValue>
            </DataListItem>)}
          </DataList>
        </section>

        <section aria-labelledby="pos-top-products" className="flex flex-col gap-4">
          <h2 id="pos-top-products" className="type-heading-sm text-text-1">{t('pos.topProducts')}</h2>
          {!summary.topProducts.length
            ? <Empty size="sm">
                <EmptyHeader>
                  <EmptyTitle icon={TrendingUp}>{t('pos.noSales')}</EmptyTitle>
                </EmptyHeader>
              </Empty>
            : <ItemGroup>
                {summary.topProducts.map(item => <Item key={item.productId} size="sm">
                  <ItemMedia variant="image">
                    <ProductThumb id={item.productId} motif={item.name}/>
                  </ItemMedia>
                  <ItemContent>
                    <ItemTitle>{item.name}</ItemTitle>
                    <ItemDescription>
                      <span className="type-code-xs">{item.productId}</span> · {t('pos.piecesCount', {count: item.quantity})}
                    </ItemDescription>
                  </ItemContent>
                  <ItemActions>
                    <span className="type-label-sm text-text-1 data">{formatRupiah(item.revenue)}</span>
                  </ItemActions>
                </Item>)}
              </ItemGroup>}
        </section>
      </div>

      {summary.lowStock.length > 0 && <section aria-labelledby="pos-restock" className="flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <h2 id="pos-restock" className="type-heading-sm text-text-1">{t('pos.restockAlerts')}</h2>
          <Badge variant="warn" size="sm">{summary.lowStock.length}</Badge>
        </div>
        <ItemGroup>
          {summary.lowStock.map(item => <Item key={item.productId}>
            <ItemMedia variant="image">
              <ProductThumb id={item.productId} motif={item.name}/>
            </ItemMedia>
            <ItemContent>
              <ItemTitle>
                <span>{item.name}</span>
                <span className="type-code-xs text-text-3">{item.productId}</span>
              </ItemTitle>
              <ItemDescription>
                <Status size="sm" status={item.totalStock === 0 ? 'fail' : 'warn'}>
                  {t('pos.piecesCount', {count: item.totalStock})}
                </Status>
              </ItemDescription>
            </ItemContent>
            <ItemActions>
              <Button variant="secondary" size="sm" onClick={() => onJumpToStock(item.productId)}>
                {t('pos.adjustStock')}
              </Button>
            </ItemActions>
          </Item>)}
        </ItemGroup>
      </section>}
    </>}
  </div>;
}
