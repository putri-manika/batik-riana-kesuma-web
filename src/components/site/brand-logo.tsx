import logo from '@/assets/logo.png';
import wordmark from '@/assets/logo-wordmark.png';
import {cn} from '@/lib/glaze/utils';

const logos = {
  full: {src: logo, width: 360, height: 141},
  wordmark: {src: wordmark, width: 360, height: 106},
};

export function BrandLogo({variant = 'full', className}: {variant?: 'full' | 'wordmark'; className?: string}) {
  const {src, width, height} = logos[variant];
  return <img src={src} alt="Batik Riana Kesuma" width={width} height={height} className={cn('w-auto', className)}/>;
}