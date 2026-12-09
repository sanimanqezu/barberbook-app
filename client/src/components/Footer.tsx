import { Link } from 'react-router-dom';
import { Scissors, MapPin, Clock } from '../art/Icons';

export default function Footer() {
  return (
    <footer className="bg-ink text-cream/70 mt-auto">
      <div className="h-2 barber-pole" />
      <div className="wrap py-14 grid gap-10 sm:grid-cols-3">
        <div>
          <div className="flex items-center gap-2.5 text-cream">
            <span className="grid place-items-center w-9 h-9 rounded-full bg-gold text-cream">
              <Scissors className="w-5 h-5" />
            </span>
            <span className="font-display text-2xl tracking-widest">BARBERBOOK</span>
          </div>
          <p className="mt-4 text-sm max-w-xs">Book the chair. Pay a small R30 deposit. Skip the wait and watch the live queue.</p>
        </div>
        <div className="text-sm">
          <div className="font-bold text-cream uppercase tracking-widest mb-3">Visit</div>
          <p className="flex items-center gap-2"><Clock className="w-4 h-4 text-gold-light" /> Mon-Sat · 08:00-18:00</p>
          <p className="flex items-center gap-2 mt-1.5"><MapPin className="w-4 h-4 text-gold-light" /> eMondlo · Vryheid, KZN</p>
        </div>
        <div className="text-sm">
          <div className="font-bold text-cream uppercase tracking-widest mb-3">Quick links</div>
          <Link to="/book" className="block hover:text-gold-light transition py-0.5">Book a cut</Link>
          <Link to="/me" className="block hover:text-gold-light transition py-0.5">My bookings</Link>
          <Link to="/terms" className="block hover:text-gold-light transition py-0.5">Terms &amp; conditions</Link>
          <Link to="/manager" className="block hover:text-gold-light transition py-0.5">Staff login</Link>
        </div>
      </div>
      <div className="wrap pb-8 flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between text-xs text-cream/40 border-t border-cream/10 pt-6">
        <span>© {new Date().getFullYear()} BarberBook. All rights reserved.</span>
        <span>Photographs via Unsplash.</span>
      </div>
    </footer>
  );
}
