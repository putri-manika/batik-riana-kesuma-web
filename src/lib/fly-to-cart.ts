export type CartAddDetail = {rect: DOMRect; src: string; from: number; done: () => void};

export async function flyToCart(from: DOMRect, src: string, target: Element, header: HTMLElement | null) {
  const to = target.getBoundingClientRect();
  const headerShift = header?.getBoundingClientRect().top ?? 0;
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top - headerShift + to.height / 2 - (from.top + from.height / 2);
  const scale = 20 / Math.max(from.width, from.height);

  const outer = document.createElement('div');
  const lane = document.createElement('div');
  const img = document.createElement('img');
  outer.setAttribute('aria-hidden', 'true');
  Object.assign(outer.style, {position: 'fixed', left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px`, zIndex: 'var(--z-overlay)', pointerEvents: 'none'});
  Object.assign(lane.style, {width: '100%', height: '100%'});
  Object.assign(img.style, {display: 'block', width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'var(--radius-panel)'});
  img.src = src;
  img.alt = '';
  lane.append(img);
  outer.append(lane);
  document.body.append(outer);
  const radius = getComputedStyle(img).borderRadius;

  try {
    const timing = {duration: 650, fill: 'forwards'} as const;
    outer.animate([{transform: 'translateX(0)'}, {transform: `translateX(${dx}px)`}], {...timing, easing: 'cubic-bezier(0.45, 0, 0.8, 0.4)'});
    lane.animate([{transform: 'translateY(0)'}, {transform: `translateY(${dy}px)`}], {...timing, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)'});
    await img.animate([
      {transform: 'scale(1)', borderRadius: radius},
      {transform: `scale(${scale})`, borderRadius: '50%'},
    ], {...timing, easing: 'cubic-bezier(0.3, 0.7, 0.4, 1)'}).finished;
    await img.animate([
      {transform: `scale(${scale})`, borderRadius: '50%', opacity: 1},
      {transform: `scale(${scale * 0.4})`, borderRadius: '50%', opacity: 0},
    ], {duration: 120, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'forwards'}).finished;
  } catch {
    return;
  } finally {
    outer.remove();
  }
}
