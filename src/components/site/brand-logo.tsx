import logo from '@/assets/logo.webp';
import wordmark from '@/assets/logo-wordmark.webp';
import {cn} from '@/lib/glaze/utils';

const logos = {
  full: {src: logo, width: 360, height: 141},
  wordmark: {src: wordmark, width: 360, height: 106},
};

export function BrandLogo({variant = 'full', loading, className}: {variant?: 'full' | 'wordmark'; loading?: 'lazy'; className?: string}) {
  const {src, width, height} = logos[variant];
  return <img src={src} alt="Batik Riana Kesuma" width={width} height={height} loading={loading} className={cn('w-auto', className)}/>;
}