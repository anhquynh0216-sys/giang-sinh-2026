'use client';

import { useState } from 'react';
import { RANDOM_WISHES } from '@/config/site';

function Gift({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 220 210" className="w-44 sm:w-52" aria-hidden="true">
      <ellipse cx="110" cy="196" rx="92" ry="9" fill="#010a17" opacity=".55" />
      <path d="M30 92h160v92a10 10 0 0 1-10 10H40a10 10 0 0 1-10-10z" fill="#f4ead2" />
      <path d="M150 92h40v92a10 10 0 0 1-10 10h-30z" fill="#dccba4" />
      <path d="M94 92h32v102H94z" fill="#cfa75a" />
      <path d="M116 92h10v102h-10z" fill="#a98242" />
      <g fill="none" stroke="#cfaf73" strokeWidth="2" strokeLinecap="round">
        <path d="M61 122v24M50.600 128l20.800 12M71.400 128l-20.800 12M160 150v24M149.600 156l20.800 12M170.400 156l-20.800 12" />
      </g>
      <g
        className="transition-transform duration-500 ease-out"
        style={{ transformOrigin: '186px 90px', transform: open ? 'translate(8px,-20px) rotate(16deg)' : 'none' }}
      >
        <path d="M22 64h176a5 5 0 0 1 5 5v22a5 5 0 0 1-5 5H22a5 5 0 0 1-5-5V69a5 5 0 0 1 5-5z" fill="#fff8e7" />
        <path d="M17 86h186v5a5 5 0 0 1-5 5H22a5 5 0 0 1-5-5z" fill="#dccba4" />
        <path d="M92 64h36v32H92z" fill="#e0bb6a" />
        <path d="M110 62C96 26 56 14 50 34c-5 18 28 28 60 28z" fill="#e0bb6a" />
        <path d="M110 62c14-36 54-48 60-28 5 18-28 28-60 28z" fill="#cfa75a" />
        <path d="M106 58C92 42 70 34 66 41c-3 7 16 15 40 17zM114 58c14-16 36-24 40-17 3 7-16 15-40 17z" fill="#8a6a34" />
        <rect x="98" y="46" width="24" height="22" rx="7" fill="#fbecb9" />
      </g>
    </svg>
  );
}

export default function RandomWish() {
  const [index, setIndex] = useState<number | null>(null);
  const next = () =>
    setIndex((current) => {
      if (current === null) return Math.floor(Math.random() * RANDOM_WISHES.length);
      // Bước nhảy từ 1 đến n-1 nên không bao giờ lặp lại lời vừa xem
      return (current + 1 + Math.floor(Math.random() * (RANDOM_WISHES.length - 1))) % RANDOM_WISHES.length;
    });

  return (
    <section className="bg-[linear-gradient(#021227,#0a2c4d)] px-5 py-16 sm:py-24">
      <div className="mx-auto flex max-w-4xl flex-col items-center gap-8 md:flex-row md:gap-14">
        <button
          type="button"
          onClick={next}
          aria-label={index === null ? 'Mở món quà' : 'Mở món quà khác'}
          className="shrink-0 rounded-3xl p-3 transition-transform hover:-translate-y-1"
        >
          <Gift open={index !== null} />
        </button>
        <div className="w-full text-center md:text-left">
          <h2 className="text-2xl leading-snug font-bold text-gold-200 sm:text-3xl">Có một món quà dành cho bạn</h2>
          <div aria-live="polite" className="mt-4">
            {index === null ? (
              <p className="text-base leading-relaxed text-cream/90 sm:text-lg">
                Mở hộp quà để nhận một lời chúc Giáng sinh.
              </p>
            ) : (
              <p
                key={index}
                className="animate-rise rounded-2xl border-l-4 border-noel bg-cream px-6 py-6 text-left text-lg leading-relaxed font-semibold text-night-900 sm:text-xl"
              >
                {RANDOM_WISHES[index]}
              </p>
            )}
          </div>
          <button type="button" onClick={next} className="btn btn-line mt-6 w-full sm:w-auto">
            {index === null ? 'Mở quà' : 'Nhận lời chúc khác'}
          </button>
        </div>
      </div>
    </section>
  );
}
