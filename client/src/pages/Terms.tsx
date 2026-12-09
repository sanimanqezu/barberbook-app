import { Link } from 'react-router-dom';
import { BarberPole } from '../art/Icons';

function Clause({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="text-2xl mb-2 flex items-baseline gap-3">
        <span className="font-display text-gold-dark">{n}</span>
        <span>{title}</span>
      </h2>
      <div className="text-ink/70 space-y-2 leading-relaxed">{children}</div>
    </section>
  );
}

export default function Terms() {
  const updated = new Date().toLocaleDateString('en-ZA', { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <div>
      <section className="bg-ink text-cream grain">
        <div className="wrap py-14 flex items-center gap-4">
          <BarberPole className="w-5 h-20" />
          <div>
            <h1 className="text-5xl sm:text-6xl">TERMS &amp; CONDITIONS</h1>
            <p className="text-cream/50 mt-1">Last updated {updated}</p>
          </div>
        </div>
        <div className="h-2 barber-pole" />
      </section>

      <div className="wrap section max-w-3xl">
        <p className="text-ink/70 mb-10">
          These terms govern your use of BarberBook to book appointments. By creating an account,
          booking a cut, or paying a deposit, you agree to them. Please read them - the deposit and
          no-show rules are designed to be fair to both you and the barbers.
        </p>

        <Clause n="1." title="Your account & each visit">
          <p>You don't create a permanent account - you start a <b>visit</b> when you book a cut, using your name, phone and (optionally) email. For quick access, your PIN is the last 5 digits of that phone number - keep it private, and sign back in on another device with your email or phone plus that PIN.</p>
          <p>Each visit is its own session. Once your haircut is marked done (by you or a barber) the session closes and you're signed out. Your next visit is a fresh start - no password to remember. Two live visits may not share the same email at the same time.</p>
        </Clause>

        <Clause n="2." title="Bookings & the chair">
          <p>A slot is only held once your deposit is paid. Prices shown are set by the shop and may change; the price you see at the time of booking is the price for that appointment. The final balance is paid in person at the shop.</p>
        </Clause>

        <Clause n="3." title="Deposit & bringing others">
          <p>A non-refundable booking deposit of <b>R30 per cut</b> is required to confirm an appointment. The deposit secures your place and is credited toward the total cost of that service when you attend.</p>
          <p>You can book for more than one person on a single visit - for example a parent booking for their children. Each person is a separate cut with its own R30 deposit, and you may add more people to your visit even while you're already in the queue.</p>
        </Clause>

        <Clause n="4." title="Reminders">
          <p>If you provide an email address, we send courtesy reminders roughly 60, 30 and 15 minutes before your appointment. These are a convenience only - missing a reminder does not excuse a missed appointment, and it remains your responsibility to arrive on time.</p>
        </Clause>

        <Clause n="5." title="Running late & rescheduling">
          <p>From 15 minutes before your appointment you may reschedule it yourself to a later open slot, subject to availability. Barbers may hold your chair for a short grace period at their discretion.</p>
        </Clause>

        <Clause n="6." title="No-shows">
          <p>If you do not arrive for a confirmed appointment, it is marked a no-show, your R30 deposit is forfeited, and you are removed from that day's queue.</p>
          <p>You may rebook within <b>3 days</b> of the missed appointment by paying a fresh deposit. Until you rebook and attend, you remain excluded from the live queue.</p>
        </Clause>

        <Clause n="7." title="Cancellations by the shop">
          <p>Occasionally the shop may need to cancel or move an appointment (for example, staff illness or load-shedding). Where this happens, your deposit is honoured toward a rebooking or refunded at the shop's discretion.</p>
        </Clause>

        <Clause n="8." title="Payments">
          <p>Deposits are processed by a third-party payment provider. BarberBook does not store your full card details. Payment is subject to that provider's own terms.</p>
        </Clause>

        <Clause n="9." title="Your information">
          <p>We collect only what is needed to manage your bookings - your name, phone number and, optionally, your email. We use it to run the queue and send reminders, and we do not sell it. You may ask the shop to update or delete your details.</p>
        </Clause>

        <Clause n="10." title="Conduct">
          <p>Please treat barbers and other customers with respect. The shop may refuse service or close an account for abusive behaviour, repeated no-shows, or misuse of the booking system.</p>
        </Clause>

        <Clause n="11." title="Changes to these terms">
          <p>We may update these terms from time to time. The date at the top shows when they last changed; continued use of BarberBook means you accept the current version.</p>
        </Clause>

        <div className="card p-6 mt-10 text-sm text-ink/60">
          Questions about these terms? Speak to the shop in person during trading hours (Mon-Sat, 08:00-18:00, eMondlo).
        </div>

        <div className="mt-10">
          <Link to="/book" className="btn-gold">Back to booking →</Link>
        </div>
      </div>
    </div>
  );
}
