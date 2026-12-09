import { useEffect, useRef, useState } from 'react';
import { Bell } from '../art/Icons';
import type { Noti } from '../types';

const timeAgo = (iso: string) => {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};

/**
 * In-app notification bell. Polls every 20s, shows an unread badge, and marks
 * everything read when opened. Reused by customers, barbers and the admin -
 * each passes its own fetch/markRead pair.
 */
export default function NotificationBell({
  fetchItems,
  markRead,
  tone = 'dark',
}: {
  fetchItems: () => Promise<Noti[]>;
  markRead: (id?: string) => Promise<unknown>;
  tone?: 'dark' | 'light';
}) {
  const [items, setItems] = useState<Noti[]>([]);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const unread = items.filter((n) => !n.read).length;

  const load = () => fetchItems().then(setItems).catch(() => {});
  useEffect(() => {
    load();
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); };
  }, []);

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (next && unread) {
      await markRead().catch(() => {});
      setItems((xs) => xs.map((n) => ({ ...n, read: true })));
    }
  };

  const btnColor = tone === 'dark' ? 'text-cream/80 hover:text-cream' : 'text-ink/60 hover:text-ink';

  return (
    <div className="relative" ref={ref}>
      <button onClick={toggle} aria-label="Notifications" className={`relative p-1.5 rounded-full transition ${btnColor}`}>
        <Bell className="w-5 h-5" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 grid place-items-center rounded-full bg-barber-red text-white text-[10px] font-bold leading-none">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 max-w-[85vw] bg-white rounded-2xl shadow-lift border border-ink/5 overflow-hidden z-50 animate-scale-in origin-top-right">
          <div className="px-4 py-3 bg-cream-dark/30 border-b border-ink/5 flex items-center justify-between">
            <span className="font-bold text-ink text-sm uppercase tracking-wider">Notifications</span>
            <Bell className="w-4 h-4 text-ink/30" />
          </div>
          <div className="max-h-96 overflow-y-auto divide-y divide-ink/5">
            {items.length === 0 && (
              <div className="px-4 py-8 text-center text-ink/40 text-sm">You're all caught up.</div>
            )}
            {items.map((n) => (
              <div key={n._id} className="px-4 py-3">
                <div className="flex items-start gap-2">
                  <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${n.read ? 'bg-transparent' : 'bg-gold'}`} />
                  <div className="min-w-0">
                    <div className="font-bold text-ink text-sm">{n.title}</div>
                    {n.body && <div className="text-ink/60 text-sm mt-0.5">{n.body}</div>}
                    <div className="text-ink/35 text-[11px] mt-1">{timeAgo(n.createdAt)}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
