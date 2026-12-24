import { COMPANIES } from '@/config/site';

/** Logo gốc trên nền trắng: không cắt, không đổi màu, không bóp méo. */
export default function LogoBar({ logos, small = false, large = false }: {
  logos: string[]; small?: boolean; large?: boolean;
}) {
  return (
    <div
      className={`inline-flex items-center justify-center rounded-xl bg-white ring-2 ring-gold-500 ${
        small ? 'gap-4 px-4 py-2' : large ? 'gap-9 px-8 py-4' : 'gap-4 px-4 py-2 sm:gap-7 sm:px-6 sm:py-3'
      }`}
    >
      {COMPANIES.map((c) => {
        const square = c.width < c.height;
        const size = small
          ? square ? 'h-11' : 'h-8'
          : large ? (square ? 'h-[clamp(4.5rem,6vw,7rem)]' : 'h-[clamp(3.2rem,4.3vw,5rem)]')
          : square ? 'h-13 sm:h-18' : 'h-9 sm:h-13';
        return logos.includes(c.logo) ? (
          <img
            key={c.id}
            src={`/${c.logo}`}
            alt={c.name}
            width={c.width}
            height={c.height}
            className={`${size} w-auto object-contain`}
          />
        ) : (
          <span key={c.id} className="text-sm leading-tight font-bold text-night-700">
            {c.name}
          </span>
        );
      })}
    </div>
  );
}
