import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../auth';
import { Scissors, ArrowRight } from '../art/Icons';
import ProfileMenu from './ProfileMenu';
import NotificationBell from './NotificationBell';
import { myNotifications, markNotiRead } from '../api';

export default function Nav() {
  const { account } = useAuth();
  const { pathname } = useLocation();
  const link = (to: string, label: string) => (
    <Link to={to} className={`nav-link text-sm uppercase tracking-wider ${pathname === to ? '!text-cream after:w-full' : ''}`}>
      {label}
    </Link>
  );

  return (
    <header className="bg-ink/90 backdrop-blur-md text-cream sticky top-0 z-40 border-b border-cream/10">
      <div className="wrap flex items-center gap-6 h-16">
        <Link to="/" className="group flex items-center gap-2.5">
          <span className="grid place-items-center w-9 h-9 rounded-full bg-gold text-cream group-hover:rotate-12 transition-transform duration-300">
            <Scissors className="w-5 h-5" />
          </span>
          <span className="font-display text-2xl tracking-widest">BARBER<span className="text-gold-light">BOOK</span></span>
        </Link>
        <nav className="ml-auto flex items-center gap-5 sm:gap-7">
          {account ? (
            <>
              <NotificationBell fetchItems={myNotifications} markRead={markNotiRead} tone="dark" />
              <ProfileMenu />
            </>
          ) : (
            <>
              {link('/', 'Book')}
              <Link to="/me" className="btn-gold !py-2 !px-4 text-sm">Sign in <ArrowRight className="w-3.5 h-3.5" /></Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
