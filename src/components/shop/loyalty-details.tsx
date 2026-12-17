import {DataList, DataListItem, DataListLabel, DataListValue} from '@/components/glaze/ui/data-list';
import {useLocale} from '@/lib/i18n/locale-context';
import type {LoyaltySummary} from '@shared/loyalty';

export function LoyaltyDetails({summary, earned}: {summary: LoyaltySummary; earned?: number}) {
  const {t} = useLocale();
  return <DataList>
    {earned !== undefined && <DataListItem><DataListLabel>{t('loyalty.earned')}</DataListLabel><DataListValue>{t('loyalty.points', {count: earned})}</DataListValue></DataListItem>}
    <DataListItem><DataListLabel>{t('loyalty.total')}</DataListLabel><DataListValue>{t('loyalty.points', {count: summary.points})}</DataListValue></DataListItem>
    <DataListItem><DataListLabel>{t('loyalty.tier')}</DataListLabel><DataListValue>{summary.tier}</DataListValue></DataListItem>
    {summary.nextTier && <DataListItem><DataListLabel>{t('loyalty.next', {tier: summary.nextTier})}</DataListLabel><DataListValue>{t('loyalty.toGo', {count: summary.pointsToNext ?? 0})}</DataListValue></DataListItem>}
  </DataList>;
}
