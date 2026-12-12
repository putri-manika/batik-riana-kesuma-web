import {useState} from 'react';
import {Icon, Ruler} from '@/components/glaze/icon';
import {Alert, AlertDescription, AlertTitle} from '@/components/glaze/ui/alert';
import {Button} from '@/components/glaze/ui/button';
import {Dialog, DialogAction, DialogBody, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger} from '@/components/glaze/ui/dialog';
import {Field, FieldLabel, FieldLegend, FieldSet} from '@/components/glaze/ui/field';
import {NumberInput} from '@/components/glaze/ui/number-input';
import {RadioGroup, RadioGroupOption} from '@/components/glaze/ui/radio-group';
import {inStockSizes, type Product, type Size} from '@/data/products';
import {useLocale} from '@/lib/i18n/locale-context';
import {recommendSize, type Fit} from '@/lib/size';

export function SizeCheckDialog({product, onPick}: {product: Product; onPick: (size: Size) => void}) {
  const {t} = useLocale();
  const [open, setOpen] = useState(false);
  const [height, setHeight] = useState<number | null>(null);
  const [weight, setWeight] = useState<number | null>(null);
  const [fit, setFit] = useState<Fit>('pas');

  const size = height && weight ? recommendSize(height, weight, fit) : null;
  const available = size ? (product.stock[size] ?? 0) > 0 : false;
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
        <div className="grid grid-cols-2 gap-3">
          <Field>
            <FieldLabel>{t('sizeDialog.height')}</FieldLabel>
            <NumberInput value={height} onValueChange={setHeight} min={120} max={210} unit="cm" placeholder="160"/>
          </Field>
          <Field>
            <FieldLabel>{t('sizeDialog.weight')}</FieldLabel>
            <NumberInput value={weight} onValueChange={setWeight} min={30} max={160} unit="kg" placeholder="55"/>
          </Field>
        </div>
        <FieldSet>
          <FieldLegend variant="label">{t('sizeDialog.fitLegend')}</FieldLegend>
          <RadioGroup value={fit} onValueChange={v => setFit(v as Fit)}>
            <RadioGroupOption value="pas" label={t('sizeDialog.fitTight')}/>
            <RadioGroupOption value="longgar" label={t('sizeDialog.fitLoose')}/>
          </RadioGroup>
        </FieldSet>
        {size && <Alert status={available ? 'ok' : 'warn'}>
          <AlertTitle>{available ? t('sizeDialog.fitsInStock', {size}) : t('sizeDialog.fitsSoldOut', {size})}</AlertTitle>
          <AlertDescription>{available
            ? t('sizeDialog.left', {stock: product.stock[size] ?? 0, size})
            : others.length ? t('sizeDialog.others', {sizes: others.join(', ')}) : t('sizeDialog.allSoldOut')}</AlertDescription>
        </Alert>}
      </DialogBody>
      <DialogFooter>
        <DialogClose render={<Button variant="secondary" size="sm"/>}>{t('sizeDialog.close')}</DialogClose>
        <DialogAction close disabled={!size || !available} onAction={() => { if (size) onPick(size); }}>{size ? t('sizeDialog.pickSize', {size}) : t('sizeDialog.pick')}</DialogAction>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}