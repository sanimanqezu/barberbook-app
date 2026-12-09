import { useEffect, useRef, useState } from 'react';
import { ChevronDown, LogOut } from 'lucide-react';
import { useAuth } from '../auth';
import { Mail, Phone } from '../art/Icons';

export default function ProfileMenu() {
  const { account, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); };
  }, []);

  if (!account) return null;
  const parts = account.fullName.trim().split(/\s+/);
  const initials = (parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '');
  const firstName = parts[0];

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu" aria-expanded={open}
        className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full hover:bg-cream/10 transition"
      >
        <span className="grid place-items-center w-8 h-8 rounded-full bg-gold text-cream text-sm font-bold uppercase">
          {initials}
        </span>
        <span className="text-sm font-bold text-cream">
          <span className="hidden sm:inline">{account.fullName}</span>
          <span className="sm:hidden">{firstName}</span>
        </span>
        <ChevronDown className={`w-4 h-4 text-cream/60 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-lift border border-ink/5 overflow-hidden z-50 animate-scale-in origin-top-right">
          <div className="flex items-center gap-3 px-4 py-4 bg-cream-dark/30 border-b border-ink/5">
            <span className="grid place-items-center w-10 h-10 rounded-full bg-gold text-cream font-bold uppercase shrink-0">{initials}</span>
            <div className="min-w-0">
              <div className="font-bold text-ink truncate">{account.fullName}</div>
              <div className="text-[11px] uppercase tracking-widest text-gold-dark font-bold">Active visit</div>
            </div>
          </div>
          <div className="px-4 py-3 space-y-2.5 text-sm text-ink/70">
            {account.email && (
              <div className="flex items-center gap-2.5 min-w-0">
                <Mail className="w-4 h-4 text-ink/40 shrink-0" />
                <span className="truncate">{account.email}</span>
              </div>
            )}
            <div className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-ink/40 shrink-0" />
              <span>{account.phone}</span>
            </div>
          </div>
          <button
            onClick={() => { setOpen(false); signOut(); }}
            role="menuitem"
            className="w-full flex items-center gap-2.5 px-4 py-3.5 text-sm font-bold text-barber-red border-t border-ink/5 hover:bg-barber-red/5 transition"
          >
            <LogOut className="w-4 h-4" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}
