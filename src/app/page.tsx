import { existsSync } from 'node:fs';
import { join } from 'node:path';
import Home from '@/components/Home';
import { COMPANIES, STAFF_PHOTOS } from '@/config/site';

// Trang tĩnh: các file ảnh được kiểm tra lúc build nên file thiếu không gây lỗi 404
export const dynamic = 'force-static';

const inPublic = (name: string) => existsSync(join(process.cwd(), 'public', name));

export default function Page() {
  return (
    <Home
      logos={COMPANIES.map((c) => c.logo).filter(inPublic)}
      staffPhotos={STAFF_PHOTOS.filter(inPublic).map((name) => `/${encodeURIComponent(name)}`)}
      hasGarland={inPublic('vong-thong.webp')}
    />
  );
}
