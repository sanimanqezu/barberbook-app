import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth';
import { listServices, createBooking, confirmBooking, myBookings, listBarbers } from '../api';
import type { Service, PaymentStart, PartyMember, QueueInfo, BarberOption } from '../types';
import { CategoryArt, Check, Scissors, Clock, ArrowRight, Plus, X } from '../art/Icons';

const CAT_ORDER = ['Cut', 'Combo', 'Beard', 'Styling', 'Add-on'];
const byCategory = (a: Service, b: Service) =>
  (CAT_ORDER.indexOf(a.category) + 1 || 99) - (CAT_ORDER.indexOf(b.category) + 1 || 99);

export default function Book() {
  const { account, signUp } = useAuth();
  const [services, setServices] = useState<Service[]>([]);
  const [barbers, setBarbers] = useState<BarberOption[]>([]);
  const [step, setStep] = useState(1);

  // selection + details (no account required up front)
  const [service, setService] = useState<Service | null>(null);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [barber, setBarber] = useState('Any barber');
  const [date, setDate] = useState('');
  const [extras, setExtras] = useState<PartyMember[]>([]); // dad's boys, etc.

  const [pay, setPay] = useState<PaymentStart | null>(null);
  const [queue, setQueue] = useState<QueueInfo | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [hasActiveBooking, setHasActiveBooking] = useState(false);

  useEffect(() => { listServices().then(setServices).catch(() => {}); }, []);
  useEffect(() => { listBarbers().then(setBarbers).catch(() => {}); }, []);

  // A logged-in visitor already in the queue can't start a second booking -
  // they finish/complete the current one (or add people from My Bookings) first.
  useEffect(() => {
    if (!account) { setHasActiveBooking(false); return; }
    myBookings()
      .then((items) => setHasActiveBooking(items.some((b) => ['Booked', 'Pending-Payment'].includes(b.status))))
      .catch(() => {});
  }, [account]);

  // If we're already in a live visit, prefill the details.
  useEffect(() => {
    if (account) {
      setFullName((v) => v || account.fullName);
      setPhone((v) => v || account.phone);
      setEmail((v) => v || account.email);
    }
  }, [account]);

  const minDateTime = useMemo(() => {
    const d = new Date(Date.now() + 20 * 60000);
    d.setSeconds(0, 0);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  }, []);

  const sortedServices = [...services].sort(byCategory);
  const validExtras = extras.filter((e) => e.serviceId && e.forName.trim());
  const partyCount = 1 + validExtras.length;
  const depositTotal = 30 * partyCount;

  const addExtra = () => setExtras((xs) => [...xs, { serviceId: service?._id || '', forName: '' }]);
  const updateExtra = (i: number, patch: Partial<PartyMember>) =>
    setExtras((xs) => xs.map((x, idx) => (idx === i ? { ...x, ...patch } : x)));
  const removeExtra = (i: number) => setExtras((xs) => xs.filter((_, idx) => idx !== i));

  // Step 2 submit: register (start the visit) if needed, then open the booking + deposit.
  const startBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!service) { setStep(1); return; }
    if (!fullName || !phone || !date) { setError('Please fill in your name, phone and a time'); return; }
    if (extras.some((x) => !x.forName.trim() || !x.serviceId)) {
      setError('Give everyone you added a name and a cut, or remove the empty row.');
      return;
    }
    setError(''); setBusy(true);
    try {
      if (!account) await signUp({ fullName, phone, email });
      const people: PartyMember[] = [
        { serviceId: service._id, forName: '' }, // the account holder
        ...validExtras,
      ];
      const p = await createBooking({ people, barber, date });
      setPay(p);
      if (p.authorizationUrl) { window.location.href = p.authorizationUrl; return; } // real Paystack
      setStep(3); // stub: demo pay
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Could not start your booking');
    } finally { setBusy(false); }
  };

  const demoPay = async (success: boolean) => {
    if (!pay) return;
    setBusy(true); setError('');
    try {
      if (!success) { setError('Payment cancelled - your slot was not booked.'); setBusy(false); return; }
      const res = await confirmBooking(pay.appointmentId, true);
      setQueue(res.queue || null);
      setStep(4);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Payment could not be confirmed');
    } finally { setBusy(false); }
  };

  const Steps = () => (
    <div className="flex items-center justify-center gap-2 mb-10">
      {['Cut', 'Details', 'Pay', 'Done'].map((l, i) => (
        <div key={l} className="flex items-center gap-2">
          <div className={`w-8 h-8 rounded-full grid place-items-center font-bold text-sm
            ${step >= i + 1 ? 'bg-gold text-ink' : 'bg-ink/10 text-ink/40'}`}>{i + 1}</div>
          <span className={`text-xs font-bold uppercase tracking-wider ${step >= i + 1 ? 'text-ink' : 'text-ink/30'}`}>{l}</span>
          {i < 3 && <div className={`w-6 h-px ${step > i + 1 ? 'bg-gold' : 'bg-ink/15'}`} />}
        </div>
      ))}
    </div>
  );

  return (
    <div>
      {/* compact photographic header */}
      <section className="relative overflow-hidden text-cream">
        <img src="/photos/fade.jpg" alt="A barber working a fresh fade" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 scrim-band" />
        <div className="wrap relative py-12 sm:py-16">
          <span className="eyebrow text-gold-light animate-fade-up"><Scissors className="w-4 h-4" /> Book in 60 seconds</span>
          <h1 className="text-5xl sm:text-7xl mt-3 leading-[0.9] animate-fade-up" style={{ animationDelay: '.1s' }}>BOOK YOUR CUT</h1>
          <p className="text-cream/75 mt-3 max-w-md animate-fade-up" style={{ animationDelay: '.2s' }}>
            Pick a cut, add your details, pay a R30 deposit - then watch the live queue.
          </p>
        </div>
        <div className="absolute bottom-0 inset-x-0 h-2 barber-pole animate-pole" />
      </section>

      <div className="wrap py-12 sm:py-16">
      {hasActiveBooking && step === 1 ? (
        <div className="card p-8 sm:p-10 max-w-lg mx-auto text-center">
          <div className="w-16 h-16 rounded-2xl bg-ink text-gold-light grid place-items-center mx-auto mb-5">
            <Check className="w-8 h-8" />
          </div>
          <h2 className="text-4xl mb-2">YOU'RE ALREADY BOOKED</h2>
          <p className="text-ink/60 mb-6">
            You've got an active cut in today's queue. Finish it (or mark it done) before booking a new
            one - or add someone to your current visit from My Bookings.
          </p>
          <Link to="/me" className="btn-gold">View my booking <ArrowRight className="w-4 h-4" /></Link>
        </div>
      ) : (
      <>
      <Steps />
      {error && (
        <p className="text-barber-red text-center font-semibold mb-5 bg-barber-red/10 rounded-xl py-2 px-4 max-w-lg mx-auto">{error}</p>
      )}

      {/* STEP 1 - choose cut (no sign-in needed) */}
      {step === 1 && (
        <>
          <h2 className="text-3xl mb-5 text-center sm:text-left">Choose your cut</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {sortedServices.map((s) => (
              <button key={s._id} onClick={() => { setService(s); setStep(2); }}
                className="group card card-hover p-5 text-left flex flex-col">
                <div className="flex items-start justify-between">
                  <div className="w-11 h-11 rounded-xl bg-ink text-gold-light grid place-items-center group-hover:bg-gold group-hover:text-cream transition">
                    <CategoryArt category={s.category} className="w-5 h-5" />
                  </div>
                  <div className="font-display text-3xl text-gold-dark">R{s.price}</div>
                </div>
                <div className="mt-4 font-semibold text-lg leading-tight group-hover:text-gold-dark transition">{s.name}</div>
                <div className="text-xs text-ink/50 flex items-center gap-1 mt-1"><Clock className="w-3 h-3" /> {s.durationMin} min · {s.category}</div>
                <div className="mt-3 pt-3 border-t border-ink/5 flex items-center gap-1 text-sm font-bold text-ink/30 group-hover:text-gold-dark group-hover:gap-2 transition-all">
                  Select <ArrowRight className="w-4 h-4" />
                </div>
              </button>
            ))}
            {services.length === 0 && <p className="text-ink/50">Loading cuts…</p>}
          </div>
        </>
      )}

      {/* STEP 2 - your details + time */}
      {step === 2 && service && (
        <form onSubmit={startBooking} className="card p-7 max-w-lg mx-auto">
          <div className="flex items-center justify-between mb-5">
            <div>
              <div className="text-xs uppercase tracking-widest text-ink/40">Your cut</div>
              <div className="text-2xl font-display">{service.name}</div>
            </div>
            <div className="font-display text-4xl text-gold-dark">R{service.price}</div>
          </div>
          <div className="space-y-4">
            <div>
              <label className="label">Full name</label>
              <input className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} required placeholder="e.g. Thabo Mokoena" />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Phone number</label>
                <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} required placeholder="082 123 4567" disabled={!!account} />
              </div>
              <div>
                <label className="label">Email (for reminders)</label>
                <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" />
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Barber</label>
                <select className="input" value={barber} onChange={(e) => setBarber(e.target.value)}>
                  <option>Any barber</option>
                  {barbers.map((b) => <option key={b.id}>{b.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Date & time</label>
                <input className="input" type="datetime-local" min={minDateTime}
                  value={date} onChange={(e) => setDate(e.target.value)} required />
              </div>
            </div>
            {!account && (
              <p className="text-xs text-ink/50">
                Your PIN will be the <b>last 5 digits</b> of your phone - that's all you need to sign in again if you switch devices.
              </p>
            )}

            {/* Party - add the boys / anyone coming with you */}
            <div className="rounded-xl border border-ink/10 p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="label !mb-0">Anyone with you?</div>
                <span className="text-xs text-ink/40">{partyCount} {partyCount === 1 ? 'person' : 'people'}</span>
              </div>
              {extras.map((x, i) => (
                <div key={i} className="flex gap-2 mb-2">
                  <input className="input !py-2 flex-1" placeholder={`Name (e.g. Junior)`}
                    value={x.forName} onChange={(e) => updateExtra(i, { forName: e.target.value })} />
                  <select className="input !py-2 flex-1" value={x.serviceId}
                    onChange={(e) => updateExtra(i, { serviceId: e.target.value })}>
                    <option value="">Pick a cut…</option>
                    {sortedServices.map((s) => <option key={s._id} value={s._id}>{s.name} - R{s.price}</option>)}
                  </select>
                  <button type="button" className="grid place-items-center px-2 text-barber-red hover:opacity-70" onClick={() => removeExtra(i)} aria-label="Remove person">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
              <button type="button" className="link text-sm inline-flex items-center gap-1" onClick={addExtra}>
                <Plus className="w-4 h-4" /> Add another person
              </button>
            </div>

            <div className="bg-cream-dark/40 rounded-xl p-4 text-sm flex items-center justify-between">
              <span>Deposit due now {partyCount > 1 && <span className="text-ink/50">(R30 × {partyCount})</span>}</span>
              <span className="font-display text-2xl text-ink">R{depositTotal}</span>
            </div>
            <div className="flex gap-3">
              <button type="button" className="btn-ghost" onClick={() => { setStep(1); setError(''); }}>← Back</button>
              <button type="submit" className="btn-gold flex-1" disabled={busy}>
                {busy ? 'Starting…' : 'Continue to payment →'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* STEP 3 - demo pay */}
      {step === 3 && pay && (
        <div className="card p-8 max-w-md mx-auto text-center">
          <div className="chip bg-gold/15 text-gold-dark mx-auto mb-4">Demo payment</div>
          <h2 className="text-3xl mb-1">Pay R{pay.deposit} deposit</h2>
          <p className="text-ink/50 text-sm mb-6">
            Running in demo mode (no real card). On deploy this redirects to Paystack via your portfolio-api.
          </p>
          <div className="flex flex-col gap-3">
            <button className="btn-gold" onClick={() => demoPay(true)} disabled={busy}>
              {busy ? 'Confirming…' : '✓ Simulate successful payment'}
            </button>
            <button className="btn-ghost" onClick={() => demoPay(false)} disabled={busy}>
              ✕ Simulate failed / cancelled
            </button>
          </div>
        </div>
      )}

      {/* STEP 4 - queue ticket */}
      {step === 4 && (
        <div className="max-w-md mx-auto">
          <div className="card overflow-hidden">
            <div className="bg-ink text-cream p-6 text-center grain">
              <Check className="w-12 h-12 text-gold mx-auto mb-2" />
              <h2 className="text-3xl">YOU'RE BOOKED!</h2>
              <p className="text-cream/60 text-sm">
                {service?.name} with {barber}{partyCount > 1 ? ` · +${partyCount - 1} more` : ''}
              </p>
            </div>
            <div className="p-6 text-center">
              {queue ? (
                <>
                  <div className="text-xs uppercase tracking-widest text-ink/40">Your place in today's queue</div>
                  <div className="font-display text-7xl text-gold-dark leading-none my-2">#{queue.position}</div>
                  <div className="text-ink/60 text-sm">{queue.ahead} ahead of you · ~{queue.estimatedWaitMin} min wait</div>
                </>
              ) : (
                <p className="text-ink/60">Booked for {new Date(date).toLocaleString('en-ZA')}.</p>
              )}
              <div className="flex items-center justify-center gap-2 mt-5 text-xs text-ink/50">
                <Scissors className="w-3.5 h-3.5 text-gold-dark" /> You stay signed in until your cut is done. We'll email you at 60, 30 & 15 minutes.
              </div>
              <Link to="/me" className="btn-gold w-full mt-6">View my booking →</Link>
            </div>
          </div>
        </div>
      )}
      </>
      )}
      </div>
    </div>
  );
}
