import {useState} from 'react';
import {Icon, Ruler} from '@/components/glaze/icon';
import {Alert, AlertDescription, AlertTitle} from '@/components/glaze/ui/alert';
import {Button} from '@/components/glaze/ui/button';
import {Dialog, DialogAction, DialogBody, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger} from '@/components/glaze/ui/dialog';
import {Field, FieldLabel, FieldLegend, FieldSet} from '@/components/glaze/ui/field';
import {NumberInput} from '@/components/glaze/ui/number-input';
import {RadioGroup, RadioGroupOption} from '@/components/glaze/ui/radio-group';
import {inStockSizes, type Product, type Size, type SizeChart} from '@/data/products';
import {useLocale} from '@/lib/i18n/locale-context';
import {recommendSize, type Fit} from '@shared/size';

export function SizeCheckDialog({product, sizeChart, madeToOrder = false, onPick}: {product: Product; sizeChart: SizeChart; madeToOrder?: boolean; onPick: (size: string) => void}) {
  const {t} = useLocale();
  const [open, setOpen] = useState(false);
  const [chest, setChest] = useState<number | null>(null);
  const [fit, setFit] = useState<Fit>('pas');

  const size = chest ? recommendSize(chest, sizeChart, fit) : null;
  const stock = size ? product.stock[size as Size] ?? 0 : 0;
  const available = madeToOrder || stock > 0;
  const others = inStockSizes(product);

  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger render={<Button variant="ghost" size="sm"/>}>
      <Icon icon={Ruler}/>{t('sizeDialog.trigger')}
    </DialogTrigger>
    <DialogContent size="sm">
      <DialogHeader>
        <DialogTitle>{t('sizeDialog.title', {name: product.name})}</DialogTitle>
        <DialogDescription>{t('sizeDialog.desc')}</DialogDescription>
      </DialogHeader>
      <DialogBody className="flex flex-col gap-4">
        <Field>
          <FieldLabel>{t('sizeDialog.chest')}</FieldLabel>
          <NumberInput value={chest} onValueChange={setChest} min={60} max={160} unit="cm" placeholder="90"/>
        </Field>
        <FieldSet>
          <FieldLegend variant="label">{t('sizeDialog.fitLegend')}</FieldLegend>
          <RadioGroup value={fit} onValueChange={v => setFit(v as Fit)}>
            <RadioGroupOption value="pas" label={t('sizeDialog.fitTight')}/>
            <RadioGroupOption value="longgar" label={t('sizeDialog.fitLoose')}/>
          </RadioGroup>
        </FieldSet>
        {chest && !size && <Alert status="warn">
          <AlertTitle>{t('sizeDialog.outOfChart')}</AlertTitle>
        </Alert>}
        {size && <Alert status={available ? 'ok' : 'warn'}>
          <AlertTitle>{madeToOrder ? t('sizeDialog.fits', {size}) : available ? t('sizeDialog.fitsInStock', {size}) : t('sizeDialog.fitsSoldOut', {size})}</AlertTitle>
          {!madeToOrder && !(available && product.stockSimulated) && <AlertDescription>{available
            ? t('sizeDialog.left', {stock, size})
            : others.length ? t('sizeDialog.others', {sizes: others.join(', ')}) : t('sizeDialog.allSoldOut')}</AlertDescription>}
        </Alert>}
      </DialogBody>
      <DialogFooter>
        <DialogClose render={<Button variant="secondary" size="sm"/>}>{t('sizeDialog.close')}</DialogClose>
        <DialogAction close disabled={!size || !available} onAction={() => { if (size) onPick(size); }}>{size ? t('sizeDialog.pickSize', {size}) : t('sizeDialog.pick')}</DialogAction>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}