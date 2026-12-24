import { SITE } from '@/config/site';
import LogoBar from './LogoBar';

export default function Hero({ logos, onSend }: { logos: string[]; onSend: () => void }) {
  return (
    <section className="relative flex min-h-[100dvh] flex-col overflow-hidden bg-[linear-gradient(100deg,#0b3559_0%,#0a2f55_38%,#021227_78%)] lg:block">
      <div className="z-10 flex justify-center px-4 pt-4 lg:hidden">
        <LogoBar logos={logos} />
      </div>

      <div className="relative min-h-[200px] w-full flex-1 lg:absolute lg:inset-y-0 lg:left-0 lg:w-[52vw]">
        <img
          src="/cay-thong.webp"
          alt="Cây thông pha lê, tuần lộc và những hộp quà"
          width={1600}
          height={1890}
          fetchPriority="high"
          className="tree-fade absolute top-0 left-1/2 h-full w-auto max-w-none -translate-x-1/2 lg:left-0 lg:w-full lg:translate-x-0 lg:object-cover lg:object-[50%_15%]"
        />
      </div>

      <div className="relative z-10 flex flex-col items-center px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center lg:ml-[50vw] lg:min-h-[100dvh] lg:justify-center lg:px-8 lg:py-10">
        <div className="hidden lg:mb-12 lg:block">
          <LogoBar logos={logos} large />
        </div>
        <h1 className="gold-text py-1 text-[clamp(2.3rem,11.5vw,3.6rem)] leading-[1.22] font-extrabold uppercase lg:text-[clamp(3rem,5.4vw,6.2rem)]">
          <span className="block whitespace-nowrap">Giáng sinh</span>
          <span className="block whitespace-nowrap">kết nối</span>
        </h1>
        <p className="mt-2 text-base font-medium text-cream sm:text-lg lg:mt-4 lg:text-xl">{SITE.tagline}</p>
        <div className="mt-5 flex w-full max-w-sm flex-col gap-3 lg:mt-9 lg:max-w-none lg:flex-row lg:justify-center">
          <button type="button" onClick={onSend} className="btn btn-gold lg:min-h-14 lg:px-8 lg:text-lg">
            Gửi ảnh &amp; lời chúc
          </button>
          <a href="#khong-gian" className="btn btn-line lg:min-h-14 lg:px-7">
            Khám phá không gian chung
          </a>
        </div>
      </div>
    </section>
  );
}
