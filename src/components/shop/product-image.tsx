import {useId} from 'react';
import {cn} from '@/lib/glaze/utils';

export type ProductImageView = 'full' | 'motif' | 'fabric';

type MotifKey = 'parang' | 'kawung' | 'truntum' | 'megamendung' | 'sido' | 'sekar' | 'lasem' | 'runway' | 'pengrajin' | 'sogan';

function resolveMotif(motif?: string): MotifKey {
  const m = (motif ?? '').toLowerCase();
  if (m.includes('parang') || m.includes('lereng')) return 'parang';
  if (m.includes('kawung')) return 'kawung';
  if (m.includes('truntum')) return 'truntum';
  if (m.includes('megamendung')) return 'megamendung';
  if (m.includes('sido')) return 'sido';
  if (m.includes('sekar')) return 'sekar';
  if (m.includes('lasem')) return 'lasem';
  if (m.includes('runway')) return 'runway';
  if (m.includes('pengrajin')) return 'pengrajin';
  return 'sogan';
}

const tileSizeByView: Record<ProductImageView, number> = {
  full: 48,
  motif: 72,
  fabric: 24,
};

const strokeOpacityByView: Record<ProductImageView, number> = {
  full: 0.48,
  motif: 0.62,
  fabric: 0.42,
};

function MotifPatternPaths({kind, size}: {kind: MotifKey; size: number}) {
  const h = size / 2;
  const q = size / 4;
  switch (kind) {
    case 'parang':
      return <>
        <path d={`M0 ${h} Q ${q} ${q} ${h} ${h} T ${size} ${h}`} fill="none" stroke="currentColor" strokeWidth="1.2"/>
        <path d={`M0 ${size} Q ${q} ${h + q} ${h} ${size} M0 0 Q ${q} ${-q} ${h} 0 T ${size} 0`} fill="none" stroke="currentColor" strokeWidth="1.2"/>
        <path d={`M-${q} ${size + q} L${size + q} -${q}`} fill="none" stroke="currentColor" strokeWidth="0.7" strokeDasharray="3 3"/>
        <circle cx={q} cy={q} r="1.2" fill="currentColor"/>
        <circle cx={h + q} cy={h + q} r="1.2" fill="currentColor"/>
      </>;
    case 'kawung':
      return <>
        <ellipse cx={h} cy={q} rx={size * 0.14} ry={q} fill="none" stroke="currentColor" strokeWidth="1.1"/>
        <ellipse cx={h} cy={h + q} rx={size * 0.14} ry={q} fill="none" stroke="currentColor" strokeWidth="1.1"/>
        <ellipse cx={q} cy={h} rx={q} ry={size * 0.14} fill="none" stroke="currentColor" strokeWidth="1.1"/>
        <ellipse cx={h + q} cy={h} rx={q} ry={size * 0.14} fill="none" stroke="currentColor" strokeWidth="1.1"/>
        <circle cx={h} cy={h} r="1.6" fill="currentColor"/>
        <circle cx="0" cy="0" r="1.2" fill="currentColor"/>
        <circle cx={size} cy="0" r="1.2" fill="currentColor"/>
        <circle cx="0" cy={size} r="1.2" fill="currentColor"/>
        <circle cx={size} cy={size} r="1.2" fill="currentColor"/>
      </>;
    case 'truntum':
      return <>
        <path d={`M${h} ${q * 0.6} L${h} ${h + q * 1.4} M${q * 0.6} ${h} L${h + q * 1.4} ${h}`} fill="none" stroke="currentColor" strokeWidth="1.1"/>
        <path d={`M${q * 1.1} ${q * 1.1} L${h + q * 0.9} ${h + q * 0.9} M${h + q * 0.9} ${q * 1.1} L${q * 1.1} ${h + q * 0.9}`} fill="none" stroke="currentColor" strokeWidth="0.9"/>
        <circle cx={h} cy={h} r="1.4" fill="currentColor"/>
        <circle cx={q * 0.5} cy={q * 0.5} r="0.9" fill="currentColor"/>
        <circle cx={size - q * 0.5} cy={q * 0.5} r="0.9" fill="currentColor"/>
        <circle cx={q * 0.5} cy={size - q * 0.5} r="0.9" fill="currentColor"/>
        <circle cx={size - q * 0.5} cy={size - q * 0.5} r="0.9" fill="currentColor"/>
      </>;
    case 'megamendung':
      return <>
        <path d={`M0 ${h} C ${q} ${q * 0.5}, ${h} ${q * 0.5}, ${h} ${h} C ${h} ${h + q * 1.5}, ${h + q} ${h + q * 1.5}, ${size} ${h}`} fill="none" stroke="currentColor" strokeWidth="1.2"/>
        <path d={`M0 ${h + q * 0.7} C ${q} ${q * 1.2}, ${h} ${q * 1.2}, ${h} ${h + q * 0.7} C ${h} ${size + q * 0.2}, ${h + q} ${size + q * 0.2}, ${size} ${h + q * 0.7}`} fill="none" stroke="currentColor" strokeWidth="0.85"/>
        <path d={`M${q * 0.5} ${q * 0.8} A ${q * 0.6} ${q * 0.6} 0 0 1 ${h - q * 0.3} ${q * 0.8}`} fill="none" stroke="currentColor" strokeWidth="0.85"/>
      </>;
    case 'sido':
      return <>
        <path d={`M${h} 0 L${size} ${h} L${h} ${size} L0 ${h} Z`} fill="none" stroke="currentColor" strokeWidth="1.1"/>
        <path d={`M${h} ${q * 0.7} L${h + q * 1.3} ${h} L${h} ${h + q * 1.3} L${q * 0.7} ${h} Z`} fill="none" stroke="currentColor" strokeWidth="0.85"/>
        <circle cx={h} cy={h} r="2" fill="none" stroke="currentColor" strokeWidth="1"/>
        <circle cx={h} cy={h} r="0.8" fill="currentColor"/>
      </>;
    case 'sekar':
      return <>
        <circle cx={h} cy={h} r={q * 1.35} fill="none" stroke="currentColor" strokeWidth="1.1"/>
        <circle cx="0" cy="0" r={q * 0.8} fill="none" stroke="currentColor" strokeWidth="0.9"/>
        <circle cx={size} cy="0" r={q * 0.8} fill="none" stroke="currentColor" strokeWidth="0.9"/>
        <circle cx="0" cy={size} r={q * 0.8} fill="none" stroke="currentColor" strokeWidth="0.9"/>
        <circle cx={size} cy={size} r={q * 0.8} fill="none" stroke="currentColor" strokeWidth="0.9"/>
        <circle cx={h} cy={h} r="1.4" fill="currentColor"/>
      </>;
    case 'lasem':
      return <>
        <path d={`M0 ${h} Q ${q} 0 ${h} ${h} T ${size} ${h}`} fill="none" stroke="currentColor" strokeWidth="1.1"/>
        <path d={`M${h} 0 Q ${size} ${q} ${h} ${h} T ${h} ${size}`} fill="none" stroke="currentColor" strokeWidth="1.1"/>
        <circle cx={q} cy={q} r="1.1" fill="currentColor"/>
        <circle cx={h + q} cy={h + q} r="1.1" fill="currentColor"/>
      </>;
    case 'runway':
      return <>
        <path d={`M0 ${h} L${size} ${h} M${h} 0 L${h} ${size}`} fill="none" stroke="currentColor" strokeWidth="0.8" strokeDasharray="2 4"/>
        <path d={`M0 0 L${size} ${size}`} fill="none" stroke="currentColor" strokeWidth="0.7"/>
      </>;
    case 'pengrajin':
      return <>
        <path d={`M0 ${q} L${size} ${q} M0 ${h + q} L${size} ${h + q}`} fill="none" stroke="currentColor" strokeWidth="0.85"/>
        <path d={`M${q} 0 L${q} ${size} M${h + q} 0 L${h + q} ${size}`} fill="none" stroke="currentColor" strokeWidth="0.85" strokeDasharray="3 2"/>
        <circle cx={h} cy={h} r="1.2" fill="currentColor"/>
      </>;
    case 'sogan':
    default:
      return <>
        <path d={`M${h} 0 L${size} ${h} L${h} ${size} L0 ${h} Z`} fill="none" stroke="currentColor" strokeWidth="1"/>
        <circle cx={h} cy={h} r="1.5" fill="currentColor"/>
        <circle cx={h} cy={q * 0.7} r="0.8" fill="currentColor"/>
        <circle cx={h} cy={size - q * 0.7} r="0.8" fill="currentColor"/>
      </>;
  }
}

// Stand-in monochrome batik motif artwork until the client's product photos arrive.
export function ProductImage({
  label = 'Foto produk',
  motif,
  view = 'full',
  className,
}: {
  label?: string;
  motif?: string;
  view?: ProductImageView;
  className?: string;
}) {
  const id = useId().replace(/:/g, '');
  const kind = resolveMotif(motif ?? label);
  const size = tileSizeByView[view];
  const opacity = strokeOpacityByView[view];

  return <div
    role="img"
    aria-label={label}
    className={cn('relative grid aspect-3/4 w-full place-items-center overflow-hidden rounded-panel bg-field text-text-3', className)}
  >
    <svg aria-hidden="true" className="absolute inset-0 size-full">
      <defs>
        <pattern id={`motif-${id}`} width={size} height={size} patternUnits="userSpaceOnUse">
          <g opacity={opacity}>
            <MotifPatternPaths kind={kind} size={size}/>
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#motif-${id})`}/>
    </svg>
    <span aria-hidden="true" className="relative z-(--z-raised) max-w-full rounded-tag bg-field px-2.5 py-1 text-center type-caption text-text-2">
      {motif ? `Motif ${motif}` : label}
    </span>
  </div>;
}

export function ProductThumb({motif}: {motif?: string}) {
  const id = useId().replace(/:/g, '');
  const kind = resolveMotif(motif);
  return <svg aria-hidden="true" viewBox="0 0 32 32" className="size-full text-text-2">
    <defs>
      <pattern id={`thumb-${id}`} width="16" height="16" patternUnits="userSpaceOnUse">
        <g opacity={0.65}>
          <MotifPatternPaths kind={kind} size={16}/>
        </g>
      </pattern>
    </defs>
    <rect width="32" height="32" fill={`url(#thumb-${id})`}/>
  </svg>;
}
