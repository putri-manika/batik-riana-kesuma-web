import {useId, useState} from 'react';
import {productPhoto, productPhotoSet} from '@/data/products';
import {cn} from '@/lib/glaze/utils';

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

export function ProductImage({id, label, motif, priority = false, sizes = '(min-width: 1152px) 272px, (min-width: 768px) 33vw, 50vw', className}: {id: string; label: string; motif?: string; priority?: boolean; sizes?: string; className?: string}) {
  const [failed, setFailed] = useState(false);
  return <div className={cn('relative aspect-4/5 w-full overflow-hidden rounded-panel border border-line-faint bg-field', className)}>
    {failed
      ? <MotifArt label={label} motif={motif}/>
      : <img
          srcSet={productPhotoSet(id)}
          sizes={sizes}
          src={productPhoto(id)}
          alt={label}
          width={720}
          height={720}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          decoding={priority ? 'sync' : 'async'}
          onError={() => setFailed(true)}
          onLoad={e => { e.currentTarget.dataset.loaded = ''; }}
          className={cn(
            'size-full object-cover transition-[opacity,scale] duration-(--dur-slide) ease-out pointer-fine:motion-safe:group-hover:scale-103',
            !priority && 'opacity-0 data-loaded:opacity-100',
          )}
        />}
  </div>;
}

// TODO-UPDATE-COMMENT: product photos arrived; this artwork now only shows when a product has no photo file
// ---
// Stand-in monochrome batik motif artwork until the client's product photos arrive.
function MotifArt({label, motif}: {label: string; motif?: string}) {
  const id = useId().replace(/:/g, '');
  const kind = resolveMotif(motif ?? label);
  return <div role="img" aria-label={label} className="relative grid size-full place-items-center text-text-3">
    <svg aria-hidden="true" className="absolute inset-0 size-full">
      <defs>
        <pattern id={`motif-${id}`} width="48" height="48" patternUnits="userSpaceOnUse">
          <g opacity={0.48}>
            <MotifPatternPaths kind={kind} size={48}/>
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#motif-${id})`}/>
    </svg>
  </div>;
}

export function ProductThumb({id, motif}: {id: string; motif?: string}) {
  const svgId = useId().replace(/:/g, '');
  const [failed, setFailed] = useState(false);
  if (!failed) return <img srcSet={productPhotoSet(id)} sizes="64px" src={productPhoto(id)} alt="" width={720} height={720} loading="lazy" decoding="async" onError={() => setFailed(true)} className="size-full object-cover"/>;
  const kind = resolveMotif(motif);
  return <svg aria-hidden="true" viewBox="0 0 32 32" className="size-full text-text-2">
    <defs>
      <pattern id={`thumb-${svgId}`} width="16" height="16" patternUnits="userSpaceOnUse">
        <g opacity={0.65}>
          <MotifPatternPaths kind={kind} size={16}/>
        </g>
      </pattern>
    </defs>
    <rect width="32" height="32" fill={`url(#thumb-${svgId})`}/>
  </svg>;
}
