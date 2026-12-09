import { Scissors } from '../art/Icons';

/** Slim one-line intro strip that sits above the nav - minimal height. */
export default function TopBar() {
  return (
    <div className="bg-gold text-ink text-center text-[11px] sm:text-xs font-bold uppercase tracking-widest py-1.5 px-4 flex items-center justify-center gap-2">
      <Scissors className="w-3.5 h-3.5" />
      <span>eMondlo's barbershop · book your cut, drop R30, skip the queue</span>
    </div>
  );
}
