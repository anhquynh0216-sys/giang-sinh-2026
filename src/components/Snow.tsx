'use client';

import { useEffect, useRef } from 'react';

/** Tuyết rơi nhẹ: ít hạt, tối đa 30 khung hình/giây, dừng khi ẩn tab. */
export default function Snow() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let width = 0;
    let height = 0;
    let frame = 0;
    let last = 0;
    const makeFlake = (y: number) => ({
      x: Math.random() * width,
      y,
      r: 0.8 + Math.random() * 2.2,
      speed: 14 + Math.random() * 26,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.25 + Math.random() * 0.5,
    });
    let flakes: ReturnType<typeof makeFlake>[] = [];

    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      const widthChanged = innerWidth !== width;
      width = innerWidth;
      height = innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#fff';
      if (widthChanged) {
        flakes = Array.from({ length: width < 768 ? 32 : 70 }, () => makeFlake(Math.random() * height));
      }
    };

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      if (now - last < 32) return;
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      ctx.clearRect(0, 0, width, height);
      for (const f of flakes) {
        f.y += f.speed * dt;
        f.x += Math.sin(now / 1600 + f.phase) * 8 * dt;
        if (f.y > height + 4) Object.assign(f, makeFlake(-4));
        ctx.globalAlpha = f.alpha;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const onVisibility = () => {
      cancelAnimationFrame(frame);
      if (!document.hidden) frame = requestAnimationFrame(draw);
    };

    resize();
    onVisibility();
    addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 z-20 h-full w-full" />;
}
