import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut } from 'lucide-react';
import {
  getMgrKey, setMgrKey, clearMgrKey, checkManager,
  getStaffToken, setStaffToken, clearStaffToken,
  managerStats, managerQueue, managerAppointments, addWalkIn,
  markComplete, markNoShow, cancelAppt, listServices, listBarbers,
  mgrBarbers, mgrAddBarber, mgrSetBarberActive, mgrReassignList, mgrAssign,
  mgrNotifications, mgrMarkRead,
  barberLogin, barberMe, barberQueue, barberClients, barberDayOffs, barberDayOff,
  barberComplete, barberNoShow, barberNotifications, barberMarkRead,
} from '../api';
import type {
  ManagerStats, QueueRow, Service, Barber, BarberClient, BarberOption, DayOff,
} from '../types';
import { BarberPole, Chair, Check, Scissors, Clock, Users, CalendarClock, Mail, Phone } from '../art/Icons';
import NotificationBell from '../components/NotificationBell';

export default function Manager() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<'admin' | 'barber' | null>(
    getMgrKey() ? 'admin' : getStaffToken() ? 'barber' : null
  );

  if (mode === 'admin') {
    return <AdminDashboard onLogout={() => { clearMgrKey(); setMode(null); navigate('/'); }} />;
  }
  if (mode === 'barber') {
    return <BarberDashboard onLogout={() => { clearStaffToken(); setMode(null); navigate('/'); }} />;
  }
  return <StaffLogin onAdmin={() => setMode('admin')} onBarber={() => setMode('barber')} />;
}

/* ------------------------------------------------------------------ login -- */

function StaffLogin({ onAdmin, onBarber }: { onAdmin: () => void; onBarber: () => void }) {
  const [tab, setTab] = useState<'barber' | 'manager'>('barber');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  // barber login
  const [ident, setIdent] = useState('');
  const [pin, setPin] = useState('');
  // manager login
  const [key, setKey] = useState('');

  const doBarber = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      const { token } = await barberLogin({ identifier: ident.trim(), pin: pin.trim() });
      setStaffToken(token); onBarber();
    } catch (e: any) {
      setErr(e?.response?.data?.message || 'Email/phone or PIN is incorrect');
    } finally { setBusy(false); }
  };

  const doManager = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true);
    setMgrKey(key);
    try { await checkManager(); onAdmin(); }
    catch { clearMgrKey(); setErr('Wrong manager key'); }
    finally { setBusy(false); }
  };

  return (
    <div className="wrap section">
      <div className="card p-8 max-w-sm mx-auto">
        <div className="text-center mb-5">
          <Scissors className="w-12 h-12 text-gold-dark mx-auto mb-2" />
          <h1 className="text-4xl">STAFF SIGN IN</h1>
        </div>

        <div className="flex gap-2 mb-5">
          <button onClick={() => { setTab('barber'); setErr(''); }}
            className={`chip flex-1 justify-center ${tab === 'barber' ? 'bg-gold text-ink' : 'bg-cream-dark/40 text-ink/60'}`}>Barber</button>
          <button onClick={() => { setTab('manager'); setErr(''); }}
            className={`chip flex-1 justify-center ${tab === 'manager' ? 'bg-gold text-ink' : 'bg-cream-dark/40 text-ink/60'}`}>Manager</button>
        </div>

        {err && <p className="text-barber-red text-sm mb-3 text-center">{err}</p>}

        {tab === 'barber' ? (
          <form onSubmit={doBarber} className="space-y-3">
            <div><label className="label">Email or phone</label>
              <input className="input" value={ident} onChange={(e) => setIdent(e.target.value)} placeholder="you@shop.co.za" required /></div>
            <div><label className="label">PIN (last 5 of your phone)</label>
              <input className="input" value={pin} onChange={(e) => setPin(e.target.value)} placeholder="12345" required /></div>
            <button className="btn-ink w-full" disabled={busy}>{busy ? 'Signing in...' : 'Enter my chair'}</button>
            <p className="text-[11px] text-ink/30 text-center mt-2">Demo barber: musa@barberbook.local / 00001</p>
          </form>
        ) : (
          <form onSubmit={doManager} className="space-y-3">
            <div><label className="label">Manager key</label>
              <input className="input" type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder="Manager key" required /></div>
            <button className="btn-ink w-full" disabled={busy}>{busy ? 'Checking...' : 'Enter dashboard'}</button>
            <p className="text-[11px] text-ink/30 text-center mt-2">Demo key: barber-admin</p>
          </form>
        )}
      </div>
    </div>
  );
}

/* ----------------------------------------------------------- shared bits -- */

/* Shared BarberBook brand block (logo + business name) used by both portals. */
function BrandMark({ subtitle }: { subtitle: string }) {
  return (
    <div className="flex items-center gap-2.5 shrink-0">
      <BarberPole className="w-4 h-11" />
      <div className="leading-tight">
        <div className="font-display text-2xl tracking-widest">BARBERBOOK</div>
        <div className="text-cream/40 text-[10px] uppercase tracking-widest">{subtitle}</div>
      </div>
    </div>
  );
}

function BarberProfileMenu({ me, onLogout }: { me: Barber | null; onLogout: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); };
  }, []);

  const name = me?.name ?? 'My chair';
  const parts = name.trim().split(/\s+/);
  const initials = (parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '');
  const firstName = parts[0];

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open}
        className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full hover:bg-cream/10 transition">
        <span className="grid place-items-center w-8 h-8 rounded-full bg-gold text-cream text-sm font-bold uppercase">{initials}</span>
        <span className="text-sm font-bold text-cream">
          <span className="hidden sm:inline">{name}</span>
          <span className="sm:hidden">{firstName}</span>
        </span>
        <ChevronDown className={`w-4 h-4 text-cream/60 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-lift border border-ink/5 overflow-hidden z-50 animate-scale-in origin-top-right">
          <div className="flex items-center gap-3 px-4 py-4 bg-cream-dark/30 border-b border-ink/5">
            <span className="grid place-items-center w-10 h-10 rounded-full bg-gold text-cream font-bold uppercase shrink-0">{initials}</span>
            <div className="min-w-0">
              <div className="font-bold text-ink truncate">{name}</div>
              <div className="text-[11px] uppercase tracking-widest text-gold-dark font-bold">Barber</div>
            </div>
          </div>
          {me && (
            <div className="px-4 py-3 space-y-2.5 text-sm text-ink/70">
              <div className="flex items-center gap-2.5 min-w-0"><Mail className="w-4 h-4 text-ink/40 shrink-0" /><span className="truncate">{me.email}</span></div>
              <div className="flex items-center gap-2.5"><Phone className="w-4 h-4 text-ink/40 shrink-0" /><span>{me.phone}</span></div>
            </div>
          )}
          <button onClick={() => { setOpen(false); onLogout(); }} role="menuitem"
            className="w-full flex items-center gap-2.5 px-4 py-3.5 text-sm font-bold text-barber-red border-t border-ink/5 hover:bg-barber-red/5 transition">
            <LogOut className="w-4 h-4" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}

function BarberNav({ me, bell, onLogout }: { me: Barber | null; bell: React.ReactNode; onLogout: () => void }) {
  return (
    <header className="bg-ink text-cream sticky top-0 z-40">
      <div className="wrap flex items-center gap-3 sm:gap-6 py-4">
        <BrandMark subtitle="Barber portal" />
        <div className="ml-auto flex items-center gap-3">
          {bell}
          <BarberProfileMenu me={me} onLogout={onLogout} />
        </div>
      </div>
    </header>
  );
}

const fmtTime = (d: string) =>
  new Date(d).toLocaleString('en-ZA', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/* ----------------------------------------------------- admin nav + profile -- */

type AdminView = 'queue' | 'walkin' | 'barbers';

function AdminProfileMenu({ onLogout }: { onLogout: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); };
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open}
        className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full hover:bg-cream/10 transition">
        <span className="grid place-items-center w-8 h-8 rounded-full bg-gold text-cream text-sm font-bold">BB</span>
        <span className="hidden sm:inline text-sm font-bold text-cream">Barber Book</span>
        <ChevronDown className={`w-4 h-4 text-cream/60 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-lift border border-ink/5 overflow-hidden z-50 animate-scale-in origin-top-right">
          <div className="flex items-center gap-3 px-4 py-4 bg-cream-dark/30 border-b border-ink/5">
            <span className="grid place-items-center w-10 h-10 rounded-full bg-gold text-cream font-bold shrink-0">BB</span>
            <div className="min-w-0">
              <div className="font-bold text-ink truncate">Barber Book</div>
              <div className="text-[11px] uppercase tracking-widest text-gold-dark font-bold">Manager</div>
            </div>
          </div>
          <div className="px-4 py-3 text-sm text-ink/70">
            <div className="flex items-center gap-2.5 min-w-0">
              <Mail className="w-4 h-4 text-ink/40 shrink-0" />
              <span className="truncate">admin@barberbook.co.za</span>
            </div>
          </div>
          <button onClick={() => { setOpen(false); onLogout(); }} role="menuitem"
            className="w-full flex items-center gap-2.5 px-4 py-3.5 text-sm font-bold text-barber-red border-t border-ink/5 hover:bg-barber-red/5 transition">
            <LogOut className="w-4 h-4" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}

function AdminNav({ view, setView, bell, onLogout }: {
  view: AdminView; setView: (v: AdminView) => void; bell: React.ReactNode; onLogout: () => void;
}) {
  const items: { key: AdminView; label: string; Icon: typeof Clock }[] = [
    { key: 'queue', label: 'Queue', Icon: Clock },
    { key: 'walkin', label: 'Walk-in', Icon: Chair },
    { key: 'barbers', label: 'Barbers', Icon: Users },
  ];
  return (
    <header className="bg-ink text-cream sticky top-0 z-40">
      <div className="wrap flex items-center gap-3 sm:gap-6 py-4">
        <BrandMark subtitle="Manager deck" />
        <nav className="flex items-center gap-1">
          {items.map(({ key, label, Icon }) => (
            <button key={key} onClick={() => setView(key)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-full text-sm font-bold uppercase tracking-wider transition ${view === key ? 'bg-gold text-ink' : 'text-cream/60 hover:text-cream hover:bg-cream/10'}`}>
              <Icon className="w-4 h-4" /> <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          {bell}
          <AdminProfileMenu onLogout={onLogout} />
        </div>
      </div>
    </header>
  );
}

/* -------------------------------------------------------- admin dashboard -- */

function AdminDashboard({ onLogout }: { onLogout: () => void }) {
  const [stats, setStats] = useState<ManagerStats | null>(null);
  const [queue, setQueue] = useState<QueueRow[]>([]);
  const [appts, setAppts] = useState<QueueRow[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [barberOpts, setBarberOpts] = useState<BarberOption[]>([]);
  const [roster, setRoster] = useState<Barber[]>([]);
  const [reassign, setReassign] = useState<QueueRow[]>([]);
  const [view, setView] = useState<AdminView>('queue');
  const [tab, setTab] = useState<'queue' | 'all'>('queue');
  const [note, setNote] = useState('');

  // walk-in
  const [wName, setWName] = useState('');
  const [wPhone, setWPhone] = useState('');
  const [wService, setWService] = useState('');
  const [wBarber, setWBarber] = useState('Any barber');
  const [wBusy, setWBusy] = useState(false);

  // add barber
  const [bName, setBName] = useState('');
  const [bEmail, setBEmail] = useState('');
  const [bPhone, setBPhone] = useState('');
  const [bBusy, setBBusy] = useState(false);

  // per-row reassignment choice
  const [pick, setPick] = useState<Record<string, string>>({});

  const refresh = async () => {
    const [s, q, a, r] = await Promise.all([managerStats(), managerQueue(), managerAppointments(), mgrReassignList()]);
    setStats(s); setQueue(q); setAppts(a); setReassign(r);
  };
  const loadRoster = () => mgrBarbers().then(setRoster).catch(() => {});

  useEffect(() => {
    refresh().catch(() => {});
    loadRoster();
    listServices().then((s) => { setServices(s); if (s[0]) setWService(s[0]._id); }).catch(() => {});
    listBarbers().then(setBarberOpts).catch(() => {});
    const t = setInterval(() => refresh().catch(() => {}), 20000);
    return () => clearInterval(t);
  }, []);

  const flash = (m: string) => { setNote(m); setTimeout(() => setNote(''), 2500); };
  const act = async (fn: () => Promise<unknown>, m: string) => {
    try { await fn(); await refresh(); flash(m); } catch { flash('Action failed'); }
  };

  const submitWalkIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wName || !wPhone || !wService) return;
    setWBusy(true);
    try {
      await addWalkIn({ fullName: wName, phone: wPhone, serviceId: wService, barber: wBarber });
      setWName(''); setWPhone('');
      await refresh(); flash('Walk-in added to the queue');
    } catch { flash('Could not add walk-in'); }
    finally { setWBusy(false); }
  };

  const submitBarber = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bName || !bEmail || !bPhone) return;
    setBBusy(true);
    try {
      await mgrAddBarber({ name: bName.trim(), email: bEmail.trim(), phone: bPhone.trim() });
      setBName(''); setBEmail(''); setBPhone('');
      loadRoster(); listBarbers().then(setBarberOpts).catch(() => {});
      flash('Barber added');
    } catch (e: any) { flash(e?.response?.data?.message || 'Could not add barber'); }
    finally { setBBusy(false); }
  };

  const toggleBarber = (b: Barber) =>
    act(() => mgrSetBarberActive(b.id, !b.active).then(loadRoster), b.active ? 'Barber deactivated' : 'Barber reactivated');

  const doAssign = (row: QueueRow) => {
    const chosen = pick[row._id] || barberOpts[0]?.name || 'Any barber';
    return act(() => mgrAssign(row._id, chosen), `Reassigned to ${chosen}`);
  };

  const Stat = ({ label, value, accent }: { label: string; value: number | string; accent?: boolean }) => (
    <div className={`card p-5 ${accent ? 'bg-ink text-cream' : ''}`}>
      <div className={`font-display text-5xl leading-none ${accent ? 'text-gold' : 'text-ink'}`}>{value}</div>
      <div className={`text-xs uppercase tracking-widest mt-1 ${accent ? 'text-cream/60' : 'text-ink/50'}`}>{label}</div>
    </div>
  );

  const rows = tab === 'queue' ? queue : appts;

  return (
    <div className="bg-cream-dark/30 min-h-screen">
      <AdminNav view={view} setView={setView}
        bell={<NotificationBell fetchItems={mgrNotifications} markRead={mgrMarkRead} tone="dark" />} onLogout={onLogout} />

      <div className="wrap py-8 space-y-8">
        {note && <div className="chip bg-green-600/15 text-green-700"><Check className="w-4 h-4" /> {note}</div>}

        {/* ---------------------------------------------------------- QUEUE -- */}
        {view === 'queue' && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              <Stat label="In queue now" value={queue.length} accent />
              <Stat label="Booked today" value={stats?.todays ?? '-'} />
              <Stat label="Completed today" value={stats?.completedToday ?? '-'} />
              <Stat label="No-shows today" value={stats?.noShowToday ?? '-'} />
              <Stat label="Total clients" value={stats?.totalClients ?? '-'} />
            </div>

            {/* REASSIGNMENT NEEDED */}
            {reassign.length > 0 && (
              <div className="card p-5 border-l-4 border-barber-red">
                <h2 className="text-2xl mb-1">NEEDS A NEW BARBER</h2>
                <p className="text-ink/50 text-sm mb-4">A barber marked a day off. These customers haven't picked a replacement yet.</p>
                <div className="space-y-3">
                  {reassign.map((r) => (
                    <div key={r._id} className="flex flex-wrap items-center gap-3 bg-cream-dark/30 rounded-xl p-3">
                      <div className="flex-1 min-w-[10rem]">
                        <div className="font-semibold">{r.client?.fullName || r.forName || 'Customer'} <span className="text-ink/40 text-sm">{r.client?.phone}</span></div>
                        <div className="text-sm text-ink/60">{r.serviceName} - was with {r.barber} - {fmtTime(r.date)}</div>
                      </div>
                      <select className="input !py-2 !w-auto" value={pick[r._id] || ''} onChange={(e) => setPick((p) => ({ ...p, [r._id]: e.target.value }))}>
                        <option value="">Pick barber...</option>
                        {barberOpts.map((b) => <option key={b.id}>{b.name}</option>)}
                      </select>
                      <button className="btn-gold !py-2 !px-4 text-sm" disabled={!pick[r._id]} onClick={() => doAssign(r)}>Assign</button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <div className="flex gap-2 mb-4">
                <button onClick={() => setTab('queue')} className={`chip ${tab === 'queue' ? 'bg-gold text-ink' : 'bg-white text-ink/60'}`}>Today's queue</button>
                <button onClick={() => setTab('all')} className={`chip ${tab === 'all' ? 'bg-gold text-ink' : 'bg-white text-ink/60'}`}>All appointments</button>
              </div>
              <div className="space-y-3">
                {rows.length === 0 && <div className="card p-8 text-center text-ink/50">Nothing here yet.</div>}
                {rows.map((a) => (
                  <div key={a._id} className="card p-4 flex flex-wrap items-center gap-4">
                    {tab === 'queue' && (
                      <div className="w-12 h-12 rounded-xl bg-ink text-gold grid place-items-center font-display text-2xl">#{a.position}</div>
                    )}
                    <div className="flex-1 min-w-[10rem]">
                      <div className="font-semibold">
                        {a.forName || a.client?.fullName || 'Walk-in'}
                        {a.forName && <span className="text-ink/40 text-sm"> (w/ {a.client?.fullName})</span>}
                        <span className="text-ink/40 text-sm"> - {a.client?.phone}</span>
                      </div>
                      <div className="text-sm text-ink/60">{a.serviceName} - {a.barber} - {fmtTime(a.date)}</div>
                    </div>
                    <span className={`chip ${a.deposit.status === 'Paid' ? 'bg-green-600/15 text-green-700' : a.deposit.status === 'Forfeited' ? 'bg-barber-red/15 text-barber-red' : 'bg-ink/10 text-ink/50'}`}>
                      R{a.deposit.amount} {a.deposit.status}
                    </span>
                    {a.status === 'Booked' ? (
                      <div className="flex gap-2">
                        <button className="btn-gold !py-1.5 !px-3 text-xs" onClick={() => act(() => markComplete(a._id), 'Marked complete')}>Done</button>
                        <button className="btn-ghost !py-1.5 !px-3 text-xs" onClick={() => act(() => markNoShow(a._id), 'Marked no-show')}>No-show</button>
                        <button className="link-danger text-xs" onClick={() => act(() => cancelAppt(a._id), 'Cancelled')}>Cancel</button>
                      </div>
                    ) : (
                      <span className="chip bg-ink/5 text-ink/50">{a.status}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* --------------------------------------------------------- WALK-IN -- */}
        {view === 'walkin' && (
          <div className="card p-6 max-w-lg">
            <div className="flex items-center gap-2 mb-1">
              <Chair className="w-7 h-7 text-gold-dark" />
              <h2 className="text-3xl">ADD WALK-IN</h2>
            </div>
            <p className="text-ink/50 text-sm mb-4">Deposit is marked paid in-shop. Creates the client if new.</p>
            <form onSubmit={submitWalkIn} className="space-y-3">
              <div><label className="label">Name</label><input className="input" value={wName} onChange={(e) => setWName(e.target.value)} required /></div>
              <div><label className="label">Phone</label><input className="input" value={wPhone} onChange={(e) => setWPhone(e.target.value)} required placeholder="082 123 4567" /></div>
              <div><label className="label">Service</label>
                <select className="input" value={wService} onChange={(e) => setWService(e.target.value)}>
                  {services.map((s) => <option key={s._id} value={s._id}>{s.name} - R{s.price}</option>)}
                </select></div>
              <div><label className="label">Barber</label>
                <select className="input" value={wBarber} onChange={(e) => setWBarber(e.target.value)}>
                  <option>Any barber</option>
                  {barberOpts.map((b) => <option key={b.id}>{b.name}</option>)}
                </select></div>
              <button className="btn-ink w-full" disabled={wBusy}>{wBusy ? 'Adding...' : '+ Add to queue'}</button>
            </form>
          </div>
        )}

        {/* --------------------------------------------------------- BARBERS -- */}
        {view === 'barbers' && (
          <div className="card p-6 max-w-xl">
            <div className="flex items-center gap-2 mb-1">
              <Users className="w-7 h-7 text-gold-dark" />
              <h2 className="text-3xl">BARBERS</h2>
            </div>
            <p className="text-ink/50 text-sm mb-4">They sign in with their email + last 5 digits of their phone.</p>
            <div className="space-y-2 mb-4">
              {roster.map((b) => (
                <div key={b.id} className="flex items-center gap-2 bg-cream-dark/30 rounded-xl px-3 py-2">
                  <div className="flex-1 min-w-0">
                    <div className={`font-semibold ${b.active ? '' : 'text-ink/40 line-through'}`}>{b.name}</div>
                    <div className="text-[11px] text-ink/40 truncate">{b.email} - {b.phone}</div>
                  </div>
                  <button className="link text-xs" onClick={() => toggleBarber(b)}>{b.active ? 'Deactivate' : 'Reactivate'}</button>
                </div>
              ))}
              {roster.length === 0 && <p className="text-ink/40 text-sm">No barbers yet.</p>}
            </div>
            <form onSubmit={submitBarber} className="space-y-2 border-t border-ink/10 pt-4">
              <input className="input !py-2" placeholder="Name" value={bName} onChange={(e) => setBName(e.target.value)} required />
              <input className="input !py-2" placeholder="Email" value={bEmail} onChange={(e) => setBEmail(e.target.value)} required />
              <input className="input !py-2" placeholder="Phone (082 123 4567)" value={bPhone} onChange={(e) => setBPhone(e.target.value)} required />
              <button className="btn-gold w-full !py-2 text-sm" disabled={bBusy}>{bBusy ? 'Adding...' : '+ Add barber'}</button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------- barber dashboard -- */

function BarberDashboard({ onLogout }: { onLogout: () => void }) {
  const [me, setMe] = useState<Barber | null>(null);
  const [queue, setQueue] = useState<QueueRow[]>([]);
  const [clients, setClients] = useState<BarberClient[]>([]);
  const [dayOffs, setDayOffs] = useState<DayOff[]>([]);
  const [note, setNote] = useState('');

  // day-off flow: closed -> form -> confirm
  const [offStage, setOffStage] = useState<'closed' | 'form' | 'confirm'>('closed');
  const [offDate, setOffDate] = useState('');
  const [offReason, setOffReason] = useState('');
  const [offBusy, setOffBusy] = useState(false);

  const refresh = async () => {
    const [q, c, d] = await Promise.all([barberQueue(), barberClients(), barberDayOffs()]);
    setQueue(q); setClients(c); setDayOffs(d);
  };
  useEffect(() => {
    barberMe().then(setMe).catch(() => {});
    refresh().catch(() => {});
    const t = setInterval(() => refresh().catch(() => {}), 20000);
    return () => clearInterval(t);
  }, []);

  const flash = (m: string) => { setNote(m); setTimeout(() => setNote(''), 3000); };
  const act = async (fn: () => Promise<unknown>, m: string) => {
    try { await fn(); await refresh(); flash(m); } catch { flash('Action failed'); }
  };

  const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  const confirmDayOff = async () => {
    setOffBusy(true);
    try {
      const res = await barberDayOff({ date: offDate, reason: offReason.trim() });
      setOffStage('closed'); setOffDate(''); setOffReason('');
      await refresh();
      flash(`Day off saved. ${res.affected} booking${res.affected === 1 ? '' : 's'} flagged - the manager and those customers were notified.`);
    } catch (e: any) { flash(e?.response?.data?.message || 'Could not submit day off'); }
    finally { setOffBusy(false); }
  };

  const prettyDay = (d: string) => new Date(d).toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div className="bg-cream-dark/30 min-h-screen">
      <BarberNav me={me}
        bell={<NotificationBell fetchItems={barberNotifications} markRead={barberMarkRead} tone="dark" />} onLogout={onLogout} />

      <div className="wrap py-8 space-y-8">
        {note && <div className="chip bg-green-600/15 text-green-700"><Check className="w-4 h-4" /> {note}</div>}

        <div className="grid sm:grid-cols-3 gap-4">
          <div className="card p-5">
            <div className="font-display text-5xl text-ink leading-none">{queue.length}</div>
            <div className="text-xs uppercase tracking-widest mt-1 text-ink/50">In your queue</div>
          </div>
          <div className="card p-5">
            <div className="font-display text-5xl text-ink leading-none">{clients.length}</div>
            <div className="text-xs uppercase tracking-widest mt-1 text-ink/50">Your clients</div>
          </div>
          <button onClick={() => { setOffStage('form'); setOffDate(''); setOffReason(''); }}
            className="card p-5 text-left hover:bg-ink hover:text-cream transition group">
            <CalendarClock className="w-7 h-7 text-gold-dark group-hover:text-gold mb-1" />
            <div className="font-bold uppercase tracking-wider text-sm">I'm off on a day</div>
            <div className="text-xs text-ink/50 group-hover:text-cream/60">Tell the shop in advance</div>
          </button>
        </div>

        {/* DAY-OFF FLOW */}
        {offStage !== 'closed' && (
          <div className="card p-6 max-w-lg">
            {offStage === 'form' ? (
              <>
                <h2 className="text-2xl mb-3">MARK A DAY OFF</h2>
                <div className="space-y-3">
                  <div><label className="label">Which day?</label>
                    <input className="input" type="date" min={today} value={offDate} onChange={(e) => setOffDate(e.target.value)} /></div>
                  <div><label className="label">Reason (optional)</label>
                    <input className="input" value={offReason} onChange={(e) => setOffReason(e.target.value)} placeholder="Doctor's appointment" /></div>
                  <div className="flex gap-2">
                    <button className="btn-ink flex-1" disabled={!offDate} onClick={() => setOffStage('confirm')}>Review</button>
                    <button className="btn-ghost" onClick={() => setOffStage('closed')}>Cancel</button>
                  </div>
                </div>
              </>
            ) : (
              <>
                <h2 className="text-2xl mb-2">CONFIRM YOUR DAY OFF</h2>
                <p className="text-ink/70 mb-4">
                  You'll be marked off on <b>{offDate ? prettyDay(offDate) : ''}</b>. We'll alert the manager and
                  notify every customer booked with you that day so they can pick another barber or reschedule.
                </p>
                <div className="flex gap-2">
                  <button className="btn-gold flex-1" disabled={offBusy} onClick={confirmDayOff}>{offBusy ? 'Submitting...' : 'Yes, confirm day off'}</button>
                  <button className="btn-ghost" onClick={() => setOffStage('form')}>Back</button>
                </div>
              </>
            )}
          </div>
        )}

        {dayOffs.length > 0 && (
          <div className="flex flex-wrap gap-2 items-center">
            <span className="text-sm text-ink/50">Upcoming days off:</span>
            {dayOffs.map((d) => (
              <span key={d._id} className="chip bg-ink/10 text-ink/70">{prettyDay(d.day)}{d.reason ? ` - ${d.reason}` : ''}</span>
            ))}
          </div>
        )}

        <div className="grid lg:grid-cols-[1.4fr_1fr] gap-8 items-start">
          {/* MY QUEUE */}
          <div>
            <h2 className="text-2xl mb-4 flex items-center gap-2"><Clock className="w-6 h-6 text-gold-dark" /> TODAY'S QUEUE</h2>
            <div className="space-y-3">
              {queue.length === 0 && <div className="card p-8 text-center text-ink/50">No cuts in your queue today.</div>}
              {queue.map((a) => (
                <div key={a._id} className="card p-4 flex flex-wrap items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-ink text-gold grid place-items-center font-display text-2xl">#{a.position}</div>
                  <div className="flex-1 min-w-[9rem]">
                    <div className="font-semibold">{a.forName || a.client?.fullName}<span className="text-ink/40 text-sm"> - {a.client?.phone}</span></div>
                    <div className="text-sm text-ink/60">{a.serviceName} - {fmtTime(a.date)}</div>
                  </div>
                  <div className="flex gap-2">
                    <button className="btn-gold !py-1.5 !px-3 text-xs" onClick={() => act(() => barberComplete(a._id), 'Marked complete')}>Done</button>
                    <button className="btn-ghost !py-1.5 !px-3 text-xs" onClick={() => act(() => barberNoShow(a._id), 'Marked no-show')}>No-show</button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* MY CLIENTS */}
          <div>
            <h2 className="text-2xl mb-4 flex items-center gap-2"><Users className="w-6 h-6 text-gold-dark" /> MY CLIENTS</h2>
            <div className="card divide-y divide-ink/5">
              {clients.length === 0 && <div className="p-6 text-center text-ink/50">No clients yet.</div>}
              {clients.map((c) => (
                <div key={c.id} className="flex items-center gap-3 px-4 py-3">
                  <span className="grid place-items-center w-9 h-9 rounded-full bg-gold/20 text-gold-dark font-bold text-sm uppercase">
                    {c.fullName.split(' ').map((w) => w[0]).slice(0, 2).join('')}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold truncate">{c.fullName}</div>
                    <div className="text-[11px] text-ink/40">{c.phone}</div>
                  </div>
                  <span className="chip bg-ink/5 text-ink/50 text-xs">{c.visits} visit{c.visits === 1 ? '' : 's'}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
