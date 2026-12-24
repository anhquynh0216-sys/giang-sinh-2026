import type { ReactNode } from 'react';
import { SITE } from '@/config/site';
import type { Viewing } from './WishModal';

export interface HeartTile { src: string; alt: string; viewing: Viewing }

// 1 = ô ảnh, 0 = trống, 2 = vùng dành cho thông điệp
const DESKTOP = ['0110110', '1111111', '1122211', '0122210', '0011100', '0001000'];
const MOBILE = ['01010', '11111', '11111', '01110', '00100'];

const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const ORNAMENTS: { bg: string; icon: ReactNode }[] = [
  { bg: 'bg-[#1c5f8c] text-white', icon: <path {...line} d="M16 4v24M5.600 10l20.800 12M26.400 10L5.600 22M12 6l4 4 4-4M12 26l4-4 4 4" /> },
  { bg: 'bg-gold-400 text-night-900', icon: <path fill="currentColor" d="m16 4 3.700 7.600 8.300 1.200-6 5.900 1.400 8.300-7.400-3.900L8.600 27 10 18.700l-6-5.900 8.300-1.200z" /> },
  { bg: 'bg-noel text-cream', icon: <path {...line} d="M6 14h20v12H6zM4 9h24v5H4zM16 9v17M16 9c-2-6-9-6-8-2 .5 2 5 2 8 2zm0 0c2-6 9-6 8-2-.5 2-5 2-8 2z" /> },
  { bg: 'bg-cream text-night-700', icon: <path fill="currentColor" d="M16 3 8 13h4l-6 8h8v7h4v-7h8l-6-8h4z" /> },
  { bg: 'bg-night-700 text-gold-200', icon: <path {...line} d="M8 22c2-2 2-5 2-8a6 6 0 0 1 12 0c0 3 0 6 2 8zM14 26h4M16 5v3" /> },
];

function Grid({ rows, tiles, onOpen, className, children }: {
  rows: string[]; tiles: HeartTile[]; onOpen: (v: Viewing) => void; className: string; children?: ReactNode;
}) {
  let n = 0;
  return (
    <div className={`gap-1.5 sm:gap-2 ${className}`} style={{ gridTemplateColumns: `repeat(${rows[0].length}, 1fr)` }}>
      {rows.flatMap((row, r) =>
        [...row].map((cell, c) => {
          if (cell !== '1') return null;
          const i = n++;
          const tile = tiles[i];
          const place = { gridRow: r + 1, gridColumn: c + 1 };
          if (tile)
            return (
              <button key={i} type="button" style={place} aria-label={`Phóng to: ${tile.alt}`} onClick={() => onOpen(tile.viewing)}
                className="aspect-square overflow-hidden rounded-lg transition-transform hover:scale-105 sm:rounded-xl">
                <img src={tile.src} alt={tile.alt} loading="lazy" className="size-full object-cover object-top" />
              </button>
            );
          const { bg, icon } = ORNAMENTS[(r + c * 2) % ORNAMENTS.length];
          return (
            <div key={i} style={place} aria-hidden="true"
              className={`flex aspect-square items-center justify-center rounded-lg sm:rounded-xl ${bg}`}>
              <svg viewBox="0 0 32 32" className="w-1/2">{icon}</svg>
            </div>
          );
        }),
      )}
      {children}
    </div>
  );
}

function Message() {
  return (
    <>
      <p className="text-xl leading-snug font-bold text-balance text-gold-200 lg:text-[1.35rem]">{SITE.heartTitle}</p>
      <p className="mt-2 text-[0.95rem] leading-relaxed text-balance text-cream">{SITE.heartText}</p>
    </>
  );
}

export default function HeartMosaic({ tiles, onOpen }: { tiles: HeartTile[]; onOpen: (v: Viewing) => void }) {
  return (
    <div>
      <Grid rows={DESKTOP} tiles={tiles} onOpen={onOpen} className="hidden md:grid">
        <div style={{ gridRow: '3 / span 2', gridColumn: '3 / span 3' }} className="flex flex-col items-center justify-center px-1 text-center">
          <Message />
        </div>
      </Grid>
      <Grid rows={MOBILE} tiles={tiles} onOpen={onOpen} className="mx-auto grid max-w-sm md:hidden" />
      <div className="mt-6 text-center md:hidden"><Message /></div>
    </div>
  );
}
