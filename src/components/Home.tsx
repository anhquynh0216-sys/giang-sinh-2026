'use client';

import { useState } from 'react';
import { SITE } from '@/config/site';
import Hero from './Hero';
import LogoBar from './LogoBar';
import RandomWish from './RandomWish';
import Snow from './Snow';
import WishForm from './WishForm';
import WishSpace from './WishSpace';

export interface Assets {
  logos: string[];
  staffPhotos: string[];
  hasGarland: boolean;
}

export default function Home({ logos, staffPhotos, hasGarland }: Assets) {
  const [formOpen, setFormOpen] = useState(false);
  const openForm = () => setFormOpen(true);

  return (
    <>
      <Snow />
      <main>
        <Hero logos={logos} onSend={openForm} />
        <RandomWish />
        <WishSpace logos={logos} staffPhotos={staffPhotos} hasGarland={hasGarland} onSend={openForm} />
      </main>
      <footer className="flex flex-col items-center gap-4 px-5 pt-6 pb-12 text-center text-sm text-cream/75">
        <LogoBar logos={logos} small />
        <p>{SITE.title} 2026</p>
      </footer>
      {formOpen && <WishForm onClose={() => setFormOpen(false)} />}
    </>
  );
}
