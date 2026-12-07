import {useState} from 'react';
import {Icon, Ruler} from '@/components/glaze/icon';
import {Alert, AlertDescription, AlertTitle} from '@/components/glaze/ui/alert';
import {Button} from '@/components/glaze/ui/button';
import {Dialog, DialogAction, DialogBody, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger} from '@/components/glaze/ui/dialog';
import {Field, FieldLabel, FieldLegend, FieldSet} from '@/components/glaze/ui/field';
import {NumberInput} from '@/components/glaze/ui/number-input';
import {RadioGroup, RadioGroupOption} from '@/components/glaze/ui/radio-group';
import {inStockSizes, type Product, type Size} from '@/data/products';
import {recommendSize, type Fit} from '@/lib/size';

export function SizeCheckDialog({product, onPick}: {product: Product; onPick: (size: Size) => void}) {
  const [open, setOpen] = useState(false);
  const [height, setHeight] = useState<number | null>(null);
  const [weight, setWeight] = useState<number | null>(null);
  const [fit, setFit] = useState<Fit>('pas');

  const size = height && weight ? recommendSize(height, weight, fit) : null;
  const available = size ? (product.stock[size] ?? 0) > 0 : false;
  const others = inStockSizes(product);

  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger render={<Button variant="ghost" size="sm"/>}>
      <Icon icon={Ruler}/>Cek ukuran saya
    </DialogTrigger>
    <DialogContent size="sm">
      <DialogHeader>
        <DialogTitle>Cek ukuran untuk {product.name}</DialogTitle>
        <DialogDescription>Masukkan tinggi dan berat badan untuk perkiraan ukuran.</DialogDescription>
      </DialogHeader>
      <DialogBody className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <Field>
            <FieldLabel>Tinggi badan</FieldLabel>
            <NumberInput value={height} onValueChange={setHeight} min={120} max={210} unit="cm" placeholder="160"/>
          </Field>
          <Field>
            <FieldLabel>Berat badan</FieldLabel>
            <NumberInput value={weight} onValueChange={setWeight} min={30} max={160} unit="kg" placeholder="55"/>
          </Field>
        </div>
        <FieldSet>
          <FieldLegend variant="label">Suka pakaian yang</FieldLegend>
          <RadioGroup value={fit} onValueChange={v => setFit(v as Fit)}>
            <RadioGroupOption value="pas" label="Pas di badan"/>
            <RadioGroupOption value="longgar" label="Sedikit longgar"/>
          </RadioGroup>
        </FieldSet>
        {size && <Alert status={available ? 'ok' : 'warn'}>
          <AlertTitle>{available ? `Ukuran ${size} cocok, stoknya ada` : `Ukuran ${size} cocok, tapi stoknya habis`}</AlertTitle>
          <AlertDescription>{available
            ? `Masih ada ${product.stock[size]} potong ukuran ${size}.`
            : others.length ? `Ukuran yang masih ada: ${others.join(', ')}.` : 'Semua ukuran produk ini sedang habis.'}</AlertDescription>
        </Alert>}
      </DialogBody>
      <DialogFooter>
        <DialogClose render={<Button variant="secondary" size="sm"/>}>Tutup</DialogClose>
        <DialogAction close disabled={!size || !available} onAction={() => { if (size) onPick(size); }}>{size ? `Pilih ukuran ${size}` : 'Pilih ukuran'}</DialogAction>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
