import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth';
import { myBookings, rescheduleBooking, confirmBooking, completeOwnBooking, addPeople, listServices, listBarbers, changeBarber } from '../api';
import type { Booking, Service, BarberOption } from '../types';
import { BarberPole, Check, Scissors } from '../art/Icons';
import AuthPanel from '../components/AuthPanel';

const STATUS_STYLE: Record<string, string> = {
  Booked: 'bg-barber-blue/15 text-barber-blue',
  'Pending-Payment': 'bg-gold/20 text-gold-dark',
  Completed: 'bg-green-600/15 text-green-700',
  'No-show': 'bg-barber-red/15 text-barber-red',
  Cancelled: 'bg-ink/10 text-ink/50',
  Rescheduled: 'bg-ink/10 text-ink/50',
};

export default function MyBookings() {
  const { account, loading, signOut } = useAuth();
  const [items, setItems] = useState<Booking[]>([]);
  const [busyId, setBusyId] = useState('');
  const [editId, setEditId] = useState('');
  const [newDate, setNewDate] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [finished, setFinished] = useState(false);

  // add-people-while-in-queue
  const [services, setServices] = useState<Service[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [apName, setApName] = useState('');
  const [apService, setApService] = useState('');
  const [adding, setAdding] = useState(false);

  const [barberOpts, setBarberOpts] = useState<BarberOption[]>([]);
  const [barberPick, setBarberPick] = useState<Record<string, string>>({});

  const load = () => myBookings().then(setItems).catch(() => {});
  useEffect(() => { if (account) load(); }, [account]);
  useEffect(() => { listServices().then((s) => { setServices(s); if (s[0]) setApService(s[0]._id); }).catch(() => {}); }, []);
  useEffect(() => { listBarbers().then(setBarberOpts).catch(() => {}); }, []);

  const doChangeBarber = async (id: string) => {
    const name = barberPick[id];
    if (!name) return;
    setBusyId(id); setErr(''); setMsg('');
    try {
      await changeBarber(id, name);
      setMsg(`You're now booked with ${name}.`);
      await load();
    } catch (e: any) {
      setErr(e?.response?.data?.message || 'Could not change barber');
    } finally { setBusyId(''); }
  };

  const minDateTime = useMemo(() => {
    const d = new Date(Date.now() + 20 * 60000); d.setSeconds(0, 0);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  }, []);

  if (loading) return <div className="wrap section text-center text-ink/50">Loading…</div>;

  // Visit finished - show a farewell, then let them head out (signed out).
  if (finished) {
    return (
      <div className="wrap section max-w-md mx-auto text-center">
        <div className="card overflow-hidden">
          <div className="bg-ink text-cream p-8 grain">
            <Scissors className="w-14 h-14 text-gold mx-auto mb-2" />
            <h1 className="text-4xl">FRESH CUT!</h1>
            <p className="text-cream/60 text-sm mt-1">Thanks for coming in. Your visit is all wrapped up.</p>
          </div>
          <div className="p-6">
            <p className="text-ink/60 text-sm mb-5">
              You've been signed out. Next time you need a cut, just book again - no password to remember.
            </p>
            <Link to="/book" className="btn-gold w-full" onClick={() => signOut()}>Book another cut →</Link>
            <Link to="/" className="link text-sm block mt-3" onClick={() => signOut()}>Back home</Link>
          </div>
        </div>
      </div>
    );
  }

  if (!account) return <div className="wrap section"><AuthPanel /></div>;

  const doComplete = async (id: string) => {
    setBusyId(id); setErr(''); setMsg('');
    try {
      const res = await completeOwnBooking(id);
      if (res.signedOut) setFinished(true); // whole visit done -> deactivated
      else { setMsg('Marked done.'); await load(); } // party still has people waiting
    } catch (e: any) {
      setErr(e?.response?.data?.message || 'Could not mark as done');
    } finally { setBusyId(''); }
  };

  const doAddPeople = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apName.trim()) { setErr('Enter the name of the person joining you.'); return; }
    if (!apService) { setErr('Pick a cut for them first.'); return; }
    setAdding(true); setErr(''); setMsg('');
    try {
      const pay = await addPeople({ people: [{ serviceId: apService, forName: apName.trim() }] });
      await confirmBooking(pay.appointmentId, true); // demo deposit (R30)
      setApName(''); setShowAdd(false);
      setMsg(`Added ${apName.trim()} to your visit.`);
      await load();
    } catch (e: any) {
      setErr(e?.response?.data?.message || 'Could not add person');
    } finally { setAdding(false); }
  };

  const doReschedule = async (id: string) => {
    if (!newDate) return;
    setBusyId(id); setErr(''); setMsg('');
    try {
      const res = await rescheduleBooking(id, newDate);
      if (res.needsPayment) {
        // no-show re-book needs a fresh deposit (demo auto-confirm)
        await confirmBooking(res.appointmentId, true);
        setMsg('Rebooked and deposit paid (demo).');
      } else {
        setMsg('Appointment moved.');
      }
      setEditId(''); setNewDate('');
      await load();
    } catch (e: any) {
      setErr(e?.response?.data?.message || 'Could not reschedule');
    } finally { setBusyId(''); }
  };

  const active = items.filter((b) => ['Booked', 'Pending-Payment'].includes(b.status));
  const past = items.filter((b) => !['Booked', 'Pending-Payment'].includes(b.status));

  return (
    <div className="wrap section">
      <div className="flex items-end justify-between mb-8">
        <h1 className="text-5xl">MY BOOKINGS</h1>
        {active.length === 0 && (
          <Link to="/book" className="btn-gold hidden sm:inline-flex">+ New booking</Link>
        )}
      </div>

      {msg && <p className="text-green-700 font-semibold mb-4 flex items-center gap-1"><Check className="w-4 h-4" /> {msg}</p>}
      {err && <p className="text-barber-red font-semibold mb-4">{err}</p>}

      {items.length === 0 && (
        <div className="card p-10 text-center">
          <p className="text-ink/60 mb-4">No bookings yet - time for a fresh cut.</p>
          <Link to="/book" className="btn-gold">Book your first cut →</Link>
        </div>
      )}

      {active.length > 0 && (
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-2xl text-ink/70">UPCOMING</h2>
          {!showAdd && (
            <button className="btn-ghost !py-2 text-sm" onClick={() => setShowAdd(true)}>+ Add someone with me</button>
          )}
        </div>
      )}

      {showAdd && active.length > 0 && (
        <form onSubmit={doAddPeople} className="card p-5 mb-4 bg-cream-dark/20">
          <div className="text-sm font-bold mb-3">Add a person to your visit - R30 deposit each</div>
          <div className="flex flex-wrap gap-2">
            <input className="input !py-2 flex-1 min-w-[10rem]" placeholder="Their name (e.g. Junior)"
              value={apName} onChange={(e) => setApName(e.target.value)} required />
            <select className="input !py-2 flex-1 min-w-[10rem]" value={apService} onChange={(e) => setApService(e.target.value)}>
              {services.map((s) => <option key={s._id} value={s._id}>{s.name} - R{s.price}</option>)}
            </select>
            <button className="btn-gold !py-2 !px-4 text-sm" disabled={adding}>{adding ? 'Adding…' : 'Add + pay R30'}</button>
            <button type="button" className="btn-ghost !py-2 !px-4 text-sm" onClick={() => setShowAdd(false)}>Cancel</button>
          </div>
        </form>
      )}

      <div className="space-y-4">
        {active.map((b) => (
          <div key={b.id} className="card p-5 sm:p-6">
            <div className="flex flex-wrap items-start gap-4">
              {b.queue && (
                <div className="shrink-0 w-24 text-center bg-ink text-cream rounded-xl py-3">
                  <div className="text-[10px] uppercase tracking-widest text-cream/50">Queue</div>
                  <div className="font-display text-4xl text-gold leading-none">#{b.queue.position}</div>
                  <div className="text-[10px] text-cream/50">~{b.queue.estimatedWaitMin}m</div>
                </div>
              )}
              <div className="flex-1 min-w-[12rem]">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-display text-2xl">{b.serviceName}</span>
                  {b.forName && <span className="chip bg-gold/15 text-gold-dark">for {b.forName}</span>}
                  <span className={`chip ${STATUS_STYLE[b.status]}`}>{b.status}</span>
                </div>
                <div className="text-ink/60 text-sm mt-1">
                  {new Date(b.date).toLocaleString('en-ZA', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · {b.barber}
                </div>
                <div className="text-sm mt-1">
                  R{b.servicePrice} total · deposit <b className={b.deposit.status === 'Paid' ? 'text-green-700' : ''}>{b.deposit.status}</b>
                </div>
              </div>
              {b.canReschedule && (
                <div className="w-full sm:w-auto">
                  {editId === b.id ? (
                    <div className="flex flex-col gap-2 bg-cream-dark/30 p-3 rounded-xl">
                      <input className="input !py-2" type="datetime-local" min={minDateTime}
                        value={newDate} onChange={(e) => setNewDate(e.target.value)} />
                      <div className="flex gap-2">
                        <button className="btn-gold !py-2 !px-4 text-sm flex-1" disabled={busyId === b.id}
                          onClick={() => doReschedule(b.id)}>{busyId === b.id ? '…' : 'Confirm'}</button>
                        <button className="btn-ghost !py-2 !px-4 text-sm" onClick={() => setEditId('')}>Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <button className="btn-ghost !py-2 text-sm" onClick={() => { setEditId(b.id); setNewDate(''); }}>
                      Reschedule
                    </button>
                  )}
                </div>
              )}
            </div>
            {b.needsReassign && (
              <div className="mt-4 pt-4 border-t border-barber-red/20 bg-barber-red/5 -mx-5 sm:-mx-6 px-5 sm:px-6 py-4 rounded-b-2xl">
                <p className="text-sm font-semibold text-barber-red mb-2">
                  {b.barber} is off that day. Pick another barber, or reschedule below.
                </p>
                <div className="flex flex-wrap gap-2 items-center">
                  <select className="input !py-2 !w-auto" value={barberPick[b.id] || ''}
                    onChange={(e) => setBarberPick((p) => ({ ...p, [b.id]: e.target.value }))}>
                    <option value="">Choose a barber...</option>
                    {barberOpts.filter((o) => o.name !== b.barber).map((o) => <option key={o.id}>{o.name}</option>)}
                  </select>
                  <button className="btn-gold !py-2 !px-4 text-sm" disabled={!barberPick[b.id] || busyId === b.id}
                    onClick={() => doChangeBarber(b.id)}>{busyId === b.id ? '...' : 'Confirm barber'}</button>
                </div>
              </div>
            )}
            {b.status === 'Booked' && (
              <div className="mt-4 pt-4 border-t border-ink/10 flex flex-wrap items-center gap-3">
                <span className="text-sm text-ink/50">Finished your cut?</span>
                <button className="btn-ink !py-2 !px-4 text-sm ml-auto" disabled={busyId === b.id}
                  onClick={() => doComplete(b.id)}>
                  {busyId === b.id ? 'Wrapping up…' : "✓ I'm done"}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {past.length > 0 && (
        <>
          <h2 className="text-2xl mt-10 mb-3 text-ink/70">HISTORY</h2>
          <div className="space-y-3">
            {past.map((b) => (
              <div key={b.id} className="flex flex-wrap items-center gap-3 bg-white/60 border border-ink/5 rounded-xl px-4 py-3">
                <span className="font-semibold">{b.serviceName}</span>
                {b.forName && <span className="text-ink/40 text-sm">for {b.forName}</span>}
                <span className={`chip ${STATUS_STYLE[b.status]}`}>{b.status}</span>
                <span className="text-ink/50 text-sm">{new Date(b.date).toLocaleDateString('en-ZA')}</span>
                {b.status === 'No-show' && b.canReschedule && (
                  <span className="ml-auto flex items-center gap-2">
                    <span className="text-xs text-barber-red">Rebook available until {new Date(b.rescheduleUntil!).toLocaleDateString('en-ZA')}</span>
                    {editId === b.id ? (
                      <span className="flex gap-1">
                        <input className="input !py-1 !px-2 text-sm" type="datetime-local" min={minDateTime}
                          value={newDate} onChange={(e) => setNewDate(e.target.value)} />
                        <button className="btn-gold !py-1 !px-3 text-xs" disabled={busyId === b.id} onClick={() => doReschedule(b.id)}>Rebook</button>
                        <button className="link-danger text-xs" onClick={() => setEditId('')}>✕</button>
                      </span>
                    ) : (
                      <button className="link text-sm" onClick={() => { setEditId(b.id); setNewDate(''); }}>Rebook</button>
                    )}
                  </span>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      <div className="flex items-center justify-center gap-2 mt-10 text-xs text-ink/40">
        <BarberPole className="w-3 h-8" /> Reminders sent to {account.email || 'your email'} at 60, 30 & 15 minutes.
      </div>
    </div>
  );
}
