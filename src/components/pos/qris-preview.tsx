import {useMemo} from 'react';
import {cn} from '@/lib/glaze/utils';

const SIZE = 21;

function buildQrMatrix(payload: string): boolean[][] {
  const grid = Array.from({length: SIZE}, () => Array<boolean>(SIZE).fill(false));
  const reserved = Array.from({length: SIZE}, () => Array<boolean>(SIZE).fill(false));

  const placeFinder = (ox: number, oy: number) => {
    for (let dy = -1; dy <= 7; dy++) {
      for (let dx = -1; dx <= 7; dx++) {
        const x = ox + dx;
        const y = oy + dy;
        if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) continue;
        reserved[y][x] = true;
        if (dx === -1 || dx === 7 || dy === -1 || dy === 7) {
          grid[y][x] = false;
        } else {
          const outer = dx === 0 || dx === 6 || dy === 0 || dy === 6;
          const inner = dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4;
          grid[y][x] = outer || inner;
        }
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(SIZE - 7, 0);
  placeFinder(0, SIZE - 7);

  for (let i = 8; i < SIZE - 8; i++) {
    reserved[6][i] = true;
    reserved[i][6] = true;
    grid[6][i] = i % 2 === 0;
    grid[i][6] = i % 2 === 0;
  }

  let hash = 2166136261;
  for (let i = 0; i < payload.length; i++) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }

  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      if (reserved[y][x]) continue;
      hash = (Math.imul(hash ^ (x * 31 + y * 17), 16777619) + 1013904223) >>> 0;
      grid[y][x] = (hash & 1) === 1;
    }
  }

  return grid;
}

export function QrisCodeSvg({payload, className}: {payload: string; className?: string}) {
  const matrix = useMemo(() => buildQrMatrix(payload), [payload]);
  return <svg
    viewBox="0 0 21 21"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={cn('text-text-1', className)}
  >
    {matrix.flatMap((row, y) => row.map((on, x) => (
      on ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="currentColor"/> : null
    )))}
  </svg>;
}
