import {useCallback, useEffect, useMemo, useState} from 'react';
import {Navigate, useNavigate} from 'react-router';
import {SHOWROOMS, type PosSale, type PosSummary, type ShowroomName} from '@shared/pos';
import {buildNoIndexSeo} from '@shared/seo';
import {Dark, Globe, Icon, Light, LogOut, Retry, Store, UserAvatar, Users} from '@/components/glaze/icon';
import {Badge} from '@/components/glaze/ui/badge';
import {Button} from '@/components/glaze/ui/button';
import {DataList, DataListItem, DataListLabel, DataListValue} from '@/components/glaze/ui/data-list';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/glaze/ui/dropdown-menu';
import {ScrollArea} from '@/components/glaze/ui/scroll-area';
import {SegmentedControl, SegmentedControlItem} from '@/components/glaze/ui/segmented-control';
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from '@/components/glaze/ui/select';
import {ReceiptView} from '@/components/pos/receipt-view';
import {paymentMethodLabel} from '@/lib/pos-receipt';
import {RegisterView} from '@/components/pos/register-view';
import {StaffDialog} from '@/components/pos/staff-dialog';
import {StockView} from '@/components/pos/stock-view';
import {SummaryView} from '@/components/pos/summary-view';
import {TransactionsView} from '@/components/pos/transactions-view';
import {BrandLogo} from '@/components/site/brand-logo';
import {toast} from '@/components/glaze/ui/toast';
import {totalStock} from '@/data/products';
import {ApiError} from '@/lib/api';
import {usePosAuth} from '@/lib/auth-client';
import {useCatalog} from '@/lib/catalog';
import {formatRupiah} from '@/lib/format';
import {useLocale} from '@/lib/i18n/locale-context';
import {getPosConfig, getPosSummary, resetPosDemo} from '@/lib/pos-api';
import {resetDemoHeldOrders} from '@/lib/pos-held';
import {useTheme} from '@/lib/theme';
import {usePageSeo} from '@/lib/use-seo';

type PosTab = 'register' | 'transactions' | 'stock' | 'summary';
type PrintTarget =
  | {kind: 'sale'; sale: PosSale}
  | {kind: 'summary'; summary: PosSummary}
  | null;

export function PosPage() {
  const {t, locale, toggleLocale} = useLocale();
  const {theme, toggleTheme} = useTheme();
  const navigate = useNavigate();
  const {user, loading, signOut} = usePosAuth();
  const {products, refresh: refreshCatalog} = useCatalog();
  usePageSeo(buildNoIndexSeo(t('pos.title'), '/pos', locale));

  const [tab, setTab] = useState<PosTab>('register');
  const [selectedShowroom, setSelectedShowroom] = useState<ShowroomName | null>(null);
  const [staffOpen, setStaffOpen] = useState(false);
  const [stockTargetId, setStockTargetId] = useState<string | null>(null);
  const [refreshSignal, setRefreshSignal] = useState(0);
  const [heldResetKey, setHeldResetKey] = useState(0);
  const [demoAvailable, setDemoAvailable] = useState(false);
  const [pendingOnlineCount, setPendingOnlineCount] = useState(0);
  const [printTarget, setPrintTarget] = useState<PrintTarget>(null);

  const activeShowroom: ShowroomName = selectedShowroom
    ?? (user && SHOWROOMS.includes(user.showroom as ShowroomName) ? (user.showroom as ShowroomName) : SHOWROOMS[0]);

  const lowStockCount = useMemo(
    () => products.filter(p => totalStock(p) <= 3 || Object.values(p.stock).some(v => (v ?? 0) <= 1)).length,
    [products],
  );

  useEffect(() => {
    let active = true;
    getPosConfig()
      .then(cfg => { if (active) setDemoAvailable(cfg.demoAvailable); })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!user) return;
    let active = true;
    getPosSummary({range: 'all', showroom: user.role === 'owner' ? 'all' : user.showroom})
      .then(s => { if (active) setPendingOnlineCount(s.pendingOnlineCount); })
      .catch(() => {});
    return () => { active = false; };
  }, [user, refreshSignal]);

  const bumpRefresh = useCallback(() => {
    setRefreshSignal(n => n + 1);
  }, []);

  const handleResetDemo = useCallback(async () => {
    try {
      await resetPosDemo();
      resetDemoHeldOrders(activeShowroom);
      setHeldResetKey(k => k + 1);
      bumpRefresh();
      await refreshCatalog();
      toast.success(t('pos.demoResetDone'));
    } catch (err) {
      toast.fail(err instanceof ApiError ? err.message : 'Gagal mereset data demo.');
    }
  }, [activeShowroom, bumpRefresh, refreshCatalog, t]);

  const triggerPrint = useCallback((target: NonNullable<PrintTarget>) => {
    setPrintTarget(target);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.print();
      });
    });
  }, []);

  const handleSignOut = async () => {
    await signOut();
    navigate('/pos/masuk', {replace: true});
  };

  if (loading) {
    return <div className="flex-1 bg-page"/>;
  }

  if (!user) {
    return <Navigate to="/pos/masuk" replace/>;
  }

  const showroomItems = SHOWROOMS.map(s => ({value: s, label: s}));
  const isOwner = user.role === 'owner';

  const tabControl = <SegmentedControl
    size="sm"
    value={tab}
    onValueChange={v => setTab(v as PosTab)}
    aria-label={t('pos.title')}
  >
    <SegmentedControlItem value="register">{t('pos.tabRegister')}</SegmentedControlItem>
    <SegmentedControlItem value="transactions" count={pendingOnlineCount || undefined}>
      {t('pos.tabTransactions')}
    </SegmentedControlItem>
    <SegmentedControlItem value="stock" count={lowStockCount || undefined}>
      {t('pos.tabStock')}
    </SegmentedControlItem>
    <SegmentedControlItem value="summary">{t('pos.tabSummary')}</SegmentedControlItem>
  </SegmentedControl>;

  return <>
    <div className="pos-screen-only flex min-h-dvh flex-col">
      <h1 className="sr-only">{t('pos.title')}</h1>

      <header className="sticky top-0 z-(--z-sticky) border-b border-line-faint bg-page">
        <div className="mx-auto flex max-w-288 items-center justify-between gap-2 px-4 py-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandLogo variant="wordmark" className="h-5 sm:h-6"/>
            {isOwner
              ? <div className="w-36 sm:w-52">
                  <Select
                    size="sm"
                    items={showroomItems}
                    value={activeShowroom}
                    onValueChange={v => v && setSelectedShowroom(v as ShowroomName)}
                  >
                    <SelectTrigger size="sm" aria-label={t('pos.showroom')}><SelectValue/></SelectTrigger>
                    <SelectContent>
                      {showroomItems.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              : <Badge>{activeShowroom}</Badge>}
          </div>

          <div className="hidden md:block">
            {tabControl}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? t('theme.toLight') : t('theme.toDark')}
            >
              <Icon icon={theme === 'dark' ? Light : Dark}/>
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="secondary" size="sm" aria-label={user.name}/>}>
                <Icon icon={UserAvatar}/>
                <span className="hidden sm:inline">{user.name}</span>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>
                    {user.name} ({isOwner ? t('pos.roleOwner') : t('pos.roleCashier')})
                  </DropdownMenuLabel>
                  {isOwner && <DropdownMenuItem onClick={() => setStaffOpen(true)}>
                    <Icon icon={Users}/>
                    {t('pos.manageStaff')}
                  </DropdownMenuItem>}
                  {isOwner && demoAvailable && <DropdownMenuItem onClick={() => void handleResetDemo()}>
                    <Icon icon={Retry}/>
                    {t('pos.resetDemo')}
                  </DropdownMenuItem>}
                  <DropdownMenuItem onClick={() => navigate('/')}>
                    <Icon icon={Store}/>
                    {t('pos.viewStore')}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={toggleLocale}>
                    <Icon icon={Globe}/>
                    {locale === 'id' ? 'English' : 'Indonesia'}
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator/>
                <DropdownMenuItem variant="destructive" onClick={() => void handleSignOut()}>
                  <Icon icon={LogOut}/>
                  {t('pos.signOut')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <div className="border-t border-line-faint px-4 py-2 md:hidden">
          <ScrollArea orientation="horizontal" className="-mx-4" viewportClassName="px-4">
            <div className="w-max">
              {tabControl}
            </div>
          </ScrollArea>
        </div>
      </header>

      <main className="flex flex-1 flex-col">
        {tab === 'register' && <RegisterView
          showroom={activeShowroom}
          demoAvailable={demoAvailable}
          heldResetKey={heldResetKey}
          onSaleCreated={() => bumpRefresh()}
          onPrintSale={sale => triggerPrint({kind: 'sale', sale})}
        />}
        {tab === 'transactions' && <TransactionsView
          showroom={isOwner ? 'all' : activeShowroom}
          refreshSignal={refreshSignal}
          onCatalogMutated={bumpRefresh}
          onPrintSale={sale => triggerPrint({kind: 'sale', sale})}
        />}
        {tab === 'stock' && <StockView
          initialProductId={stockTargetId}
          onInitialProductConsumed={() => setStockTargetId(null)}
          onCatalogMutated={bumpRefresh}
        />}
        {tab === 'summary' && <SummaryView
          user={user}
          refreshSignal={refreshSignal}
          onJumpToStock={productId => {
            setStockTargetId(productId);
            setTab('stock');
          }}
          onPrintSummary={summary => triggerPrint({kind: 'summary', summary})}
        />}
      </main>

      {isOwner && <StaffDialog open={staffOpen} onOpenChange={setStaffOpen} currentUser={user}/>}
    </div>

    <div aria-hidden="true" className="pos-print-only">
      {printTarget?.kind === 'sale' && <ReceiptView sale={printTarget.sale}/>}
      {printTarget?.kind === 'summary' && <div className="pos-receipt-paper flex flex-col gap-3">
        <div className="border-b border-line pb-2 text-center">
          <p className="type-heading-sm">{t('brand')}</p>
          <p className="type-caption">{printTarget.summary.showroom === 'all' ? t('pos.allShowrooms') : printTarget.summary.showroom}</p>
        </div>
        <DataList variant="plain">
          <DataListItem>
            <DataListLabel>{t('pos.netRevenue')}</DataListLabel>
            <DataListValue>{formatRupiah(printTarget.summary.netRevenue)}</DataListValue>
          </DataListItem>
          <DataListItem>
            <DataListLabel>{t('pos.paidSales')}</DataListLabel>
            <DataListValue>{printTarget.summary.paidCount}</DataListValue>
          </DataListItem>
          <DataListItem>
            <DataListLabel>{t('pos.piecesSold')}</DataListLabel>
            <DataListValue>{printTarget.summary.piecesSold}</DataListValue>
          </DataListItem>
          <DataListItem>
            <DataListLabel>{t('pos.cashDrawer')}</DataListLabel>
            <DataListValue>{formatRupiah(printTarget.summary.cashDrawerTotal)}</DataListValue>
          </DataListItem>
          {printTarget.summary.byPayment.map(row => <DataListItem key={row.payment}>
            <DataListLabel>{paymentMethodLabel(row.payment, t)} ({row.count})</DataListLabel>
            <DataListValue>{formatRupiah(row.total)}</DataListValue>
          </DataListItem>)}
        </DataList>
      </div>}
    </div>
  </>;
}
