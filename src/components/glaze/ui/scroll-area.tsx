import {ScrollArea as ScrollAreaPrimitive} from '@base-ui/react/scroll-area';
import type {Ref, UIEvent} from 'react';
import {cn} from '@/lib/glaze/utils';

type Orientation = 'vertical' | 'horizontal';

function ScrollArea({className, viewportClassName, viewportRef, onViewportScroll, orientation = 'vertical', children, ...props}: ScrollAreaPrimitive.Root.Props & {viewportClassName?: string; viewportRef?: Ref<HTMLDivElement>; onViewportScroll?: (e: UIEvent<HTMLDivElement>) => void; orientation?: Orientation}) {
  return <ScrollAreaPrimitive.Root data-slot="scroll-area" className={cn('relative min-h-0 min-w-0 overflow-hidden', className)} {...props}>
    <ScrollAreaPrimitive.Viewport ref={viewportRef} onScroll={onViewportScroll} data-slot="scroll-area-viewport" className={cn('size-full overscroll-contain rounded-[inherit] focus-visible:focus-ring-inset', viewportClassName)}>
      {children}
    </ScrollAreaPrimitive.Viewport>
    <ScrollBar orientation={orientation}/>
  </ScrollAreaPrimitive.Root>;
}

function ScrollBar({className, orientation = 'vertical', ...props}: ScrollAreaPrimitive.Scrollbar.Props) {
  return <ScrollAreaPrimitive.Scrollbar
    data-slot="scroll-area-scrollbar"
    orientation={orientation}
    className={cn(
      'flex touch-none p-px opacity-0 transition-[opacity,background-color] duration-(--dur-state) ease-out select-none hover:bg-hover data-hovering:opacity-100 data-scrolling:opacity-100 pointer-coarse:hidden',
      orientation === 'vertical' ? 'h-full w-2.5' : 'h-2.5 flex-col',
      className,
    )}
    {...props}
  >
    <ScrollAreaPrimitive.Thumb
      data-slot="scroll-area-thumb"
      className={cn('relative flex-1 rounded-pill bg-(--scrollbar-thumb) transition-[scale] duration-(--dur-press) ease-out', orientation === 'vertical' ? 'my-1 active:scale-y-95' : 'mx-1 active:scale-x-98')}
    />
  </ScrollAreaPrimitive.Scrollbar>;
}

export {ScrollArea, ScrollBar};
