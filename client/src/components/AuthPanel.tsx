import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth';
import { BarberPole } from '../art/Icons';

/**
 * Sign back into a LIVE visit on another device. There is no "sign up" here -
 * new visits always start by booking a cut. The PIN is the last 5 digits of
 * the phone used for that booking.
 */
export default function AuthPanel({ onDone }: { onDone?: () => void }) {
  const { signIn } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await signIn(identifier, pin);
      onDone?.();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Could not sign in');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card p-7 max-w-md mx-auto">
      <div className="flex items-center gap-2 mb-1">
        <BarberPole className="w-4 h-11" />
        <h2 className="text-3xl">Pick up your booking</h2>
      </div>
      <p className="text-ink/60 text-sm mb-5">
        Switched phones? Sign back into your current visit with the email or number you booked with.
      </p>
      {error && <p className="text-barber-red text-sm mb-3 font-semibold">{error}</p>}
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label">Email or phone number</label>
          <input className="input" value={identifier} onChange={(e) => setIdentifier(e.target.value)}
            required placeholder="you@email.com or 082 123 4567" />
        </div>
        <div>
          <label className="label">PIN - last 5 digits of your phone</label>
          <input className="input tracking-[0.4em] text-lg" value={pin} onChange={(e) => setPin(e.target.value)}
            required inputMode="numeric" maxLength={5} placeholder="•••••" />
        </div>
        <button className="btn-gold w-full" disabled={busy}>
          {busy ? 'Please wait…' : 'Sign in'}
        </button>
      </form>
      <p className="text-sm text-center text-ink/50 mt-4">
        First time, or back for a new cut?{' '}
        <Link to="/book" className="link">Book a cut →</Link>
      </p>
    </div>
  );
}
