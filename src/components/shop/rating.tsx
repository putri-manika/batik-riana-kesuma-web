import {Icon, Star} from '@/components/glaze/icon';

export function Rating({rating, reviews}: {rating: number; reviews: number}) {
  return <p className="flex items-center gap-1 type-caption text-text-2 data">
    <Icon icon={Star} size={12} weight="fill" className="text-text-1"/>
    <span className="text-text-1">{rating.toFixed(1)}</span>
    <span>({reviews} ulasan)</span>
  </p>;
}
