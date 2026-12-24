'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Wish } from './types';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const PAGE = 500;
const REFRESH_MS = 60_000;

let client: SupabaseClient | null = null;
function getClient() {
  if (!url || !key) return null;
  client ??= createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}

async function fetchApproved(supabase: SupabaseClient): Promise<Wish[]> {
  const all: Wish[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('wishes')
      .select('id, sender_name, company, recipient_type, recipient_name, message, image_path, created_at')
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(from, from + PAGE - 1);
    if (error) throw error;
    for (const { image_path, ...row } of data) {
      all.push({
        ...row,
        image_url: image_path ? `${url}/storage/v1/object/public/wishes-public/${image_path}` : null,
      } as Wish);
    }
    if (data.length < PAGE) return all;
  }
}

export type WishesState = 'loading' | 'ready' | 'error';

/** Đọc lời chúc đã duyệt và tự cập nhật: Realtime là chính, tải lại mỗi phút là dự phòng. */
export function useWishes() {
  const [wishes, setWishes] = useState<Wish[]>([]);
  const [state, setState] = useState<WishesState>('loading');
  const latest = useRef(0);

  const refresh = useCallback(async () => {
    const supabase = getClient();
    if (!supabase) {
      if (process.env.NODE_ENV === 'development') setWishes((await import('./samples')).SAMPLE_WISHES);
      setState('ready');
      return;
    }
    const ticket = ++latest.current;
    try {
      const rows = await fetchApproved(supabase);
      if (ticket !== latest.current) return; // Đã có lượt tải mới hơn
      setWishes(rows);
      setState('ready');
    } catch (error) {
      if (ticket !== latest.current) return;
      console.error('[wishes]', error);
      setState((s) => (s === 'ready' ? s : 'error')); // Đang có dữ liệu thì giữ nguyên
    }
  }, []);

  useEffect(() => {
    void refresh();
    const supabase = getClient();
    if (!supabase) return;

    let debounce: ReturnType<typeof setTimeout> | undefined;
    const onSignal = () => {
      clearTimeout(debounce);
      debounce = setTimeout(refresh, 400);
    };
    const channel = supabase
      .channel('wishes:public', { config: { private: true } })
      .on('broadcast', { event: 'changed' }, onSignal)
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') onSignal(); // Bù lại những gì lỡ mất khi rớt mạng
      });

    const poll = setInterval(() => {
      if (!document.hidden) void refresh();
    }, REFRESH_MS);
    const onVisible = () => {
      if (!document.hidden) onSignal();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      clearTimeout(debounce);
      clearInterval(poll);
      document.removeEventListener('visibilitychange', onVisible);
      void supabase.removeChannel(channel);
    };
  }, [refresh]);

  return { wishes, state, refresh };
}
