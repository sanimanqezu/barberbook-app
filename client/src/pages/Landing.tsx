import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HandCoins, ListOrdered } from 'lucide-react';
import { listServices } from '../api';
import type { Service } from '../types';
import { Scissors, Check, CategoryArt, ArrowRight, Clock, Bell } from '../art/Icons';

export default function Landing() {
  const [services, setServices] = useState<Service[]>([]);
  useEffect(() => { listServices().then(setServices).catch(() => {}); }, []);

  const grouped = services.reduce<Record<string, Service[]>>((acc, s) => {
    (acc[s.category] ||= []).push(s);
    return acc;
  }, {});
  const CAT_ORDER = ['Cut', 'Combo', 'Beard', 'Styling', 'Add-on'];
  const groups = Object.entries(grouped).sort(
    (a, b) => (CAT_ORDER.indexOf(a[0]) + 1 || 99) - (CAT_ORDER.indexOf(b[0]) + 1 || 99),
  );

  return (
    <div>
      {/* ───────── HERO ───────── */}
      <section className="relative min-h-[88vh] flex items-end overflow-hidden text-cream">
        <img
          src="/photos/hero.jpg" alt="A barber trimming a client's beard with scissors"
          className="absolute inset-0 w-full h-full object-cover animate-slow-zoom"
        />
        <div className="absolute inset-0 scrim-hero" />
        <div className="wrap relative pb-20 pt-32 w-full">
          <div className="max-w-2xl">
            <span className="eyebrow text-gold-light animate-fade-up" style={{ animationDelay: '.05s' }}>
              <Scissors className="w-4 h-4" /> eMondlo · Vryheid
            </span>
            <h1 className="mt-5 text-6xl sm:text-8xl leading-[0.86] animate-fade-up" style={{ animationDelay: '.15s' }}>
              SKIP THE WAIT.<br /><span className="text-gold-light">OWN THE CHAIR.</span>
            </h1>
            <p className="mt-6 text-lg text-cream/80 max-w-md animate-fade-up" style={{ animationDelay: '.28s' }}>
              Book a real barber in seconds, hold your spot with a small R30 deposit, and
              watch the live queue from your couch.
            </p>
            <div className="mt-8 flex flex-wrap gap-3 animate-fade-up" style={{ animationDelay: '.4s' }}>
              <Link to="/book" className="btn-gold text-base">Book a cut <ArrowRight className="w-4 h-4" /></Link>
              <a href="#menu" className="btn-ghost-light text-base">See the menu</a>
            </div>
          </div>
        </div>

        {/* floating live-queue card */}
        <div className="hidden lg:block absolute right-10 top-28 animate-fade-up" style={{ animationDelay: '.5s' }}>
          <div className="card p-5 w-52 text-ink animate-float">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-ink/50">
              <span className="w-2 h-2 rounded-full bg-gold animate-pulse" /> Live queue
            </div>
            <div className="font-display text-6xl text-gold-dark leading-none mt-1">#2</div>
            <div className="text-xs text-ink/50 mt-1">You're next · ~30 min</div>
          </div>
        </div>

        <div className="absolute bottom-0 inset-x-0 h-2.5 barber-pole animate-pole" />
      </section>

      {/* ───────── TRUST STRIP ───────── */}
      <section className="bg-ink text-cream/80">
        <div className="wrap py-5 grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
          {[
            { icon: <HandCoins className="w-5 h-5 text-gold-light" />, t: 'R30 holds your chair' },
            { icon: <ListOrdered className="w-5 h-5 text-gold-light" />, t: 'Live queue position' },
            { icon: <Bell className="w-5 h-5 text-gold-light" />, t: 'Reminders by email' },
            { icon: <Clock className="w-5 h-5 text-gold-light" />, t: 'No calls, no apps' },
          ].map((f) => (
            <div key={f.t} className="flex items-center gap-2.5 font-semibold">{f.icon}{f.t}</div>
          ))}
        </div>
      </section>

      {/* ───────── MENU ───────── */}
      <section id="menu" className="section">
        <div className="wrap grid lg:grid-cols-[0.8fr_1.2fr] gap-10 lg:gap-14 items-start">
          {/* heading + photo */}
          <div className="lg:sticky lg:top-28">
            <span className="eyebrow text-gold-dark"><Scissors className="w-4 h-4" /> The menu</span>
            <h2 className="text-5xl sm:text-6xl mt-3 leading-[0.9]">REAL CUTS,<br />REAL PRICES.</h2>
            <p className="text-ink/60 mt-4 max-w-sm">
              Fades, chiskops, beard trims and more - every price set by the shop, shown
              upfront. No surprises in the chair.
            </p>
            <Link to="/book" className="btn-ink mt-6">Book now <ArrowRight className="w-4 h-4" /></Link>
            <div className="frame mt-8 aspect-[4/3] hidden lg:block">
              <img src="/photos/interior.jpg" alt="The barbershop interior with brick walls and classic chairs" />
            </div>
          </div>

          {/* the list */}
          <div className="space-y-9">
            {groups.map(([cat, items]) => (
              <div key={cat}>
                <div className="flex items-center gap-3 mb-4">
                  <span className="grid place-items-center w-9 h-9 rounded-full bg-ink text-gold-light">
                    <CategoryArt category={cat} className="w-4 h-4" />
                  </span>
                  <h3 className="text-2xl tracking-widest">{cat.toUpperCase()}</h3>
                  <div className="flex-1 h-px bg-ink/10" />
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  {items.map((s) => (
                    <div key={s._id} className="group flex items-center justify-between card card-hover px-4 py-3.5">
                      <div>
                        <div className="font-semibold group-hover:text-gold-dark transition">{s.name}</div>
                        <div className="text-xs text-ink/50 flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3" /> {s.durationMin} min
                        </div>
                      </div>
                      <div className="font-display text-3xl text-gold-dark">R{s.price}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            {services.length === 0 && <p className="text-ink/50">Loading the menu…</p>}
          </div>
        </div>
      </section>

      {/* ───────── HOW IT WORKS + R30 (last section) ───────── */}
      <section className="section bg-ink text-cream grain">
        <div className="wrap">
          <div className="text-center max-w-xl mx-auto mb-14">
            <span className="eyebrow text-gold-light justify-center"><Scissors className="w-4 h-4" /> How it works</span>
            <h2 className="text-5xl sm:text-6xl mt-3">THREE STEPS TO A FRESH CUT</h2>
            <p className="text-cream/60 mt-3">No apps to download, no phone calls. Book from your couch.</p>
          </div>

          <div className="grid sm:grid-cols-3 gap-5">
            {[
              { icon: <Scissors className="w-7 h-7" />, t: 'Pick your cut', d: 'Choose from fades, chiskops, beard trims and more - the price is shown upfront.' },
              { icon: <HandCoins className="w-7 h-7" />, t: 'Pay R30 deposit', d: 'A small deposit locks your slot. Pay the rest in the chair. No-show, you lose it.' },
              { icon: <ListOrdered className="w-7 h-7" />, t: 'Watch the queue', d: 'See your live position and get reminders at 60, 30 and 15 minutes.' },
            ].map((s, i) => (
              <div key={i} className="group rounded-2xl bg-cream/5 hover:bg-cream/10 border border-cream/10 p-7 transition-all duration-300 hover:-translate-y-1">
                <div className="w-14 h-14 rounded-2xl bg-gold text-cream grid place-items-center mb-5 group-hover:scale-105 transition">
                  {s.icon}
                </div>
                <div className="font-display text-sm text-gold-light tracking-widest mb-1">STEP {i + 1}</div>
                <h3 className="text-2xl mb-2">{s.t}</h3>
                <p className="text-cream/60 text-sm">{s.d}</p>
              </div>
            ))}
          </div>

          {/* R30 fairness - photo + policy */}
          <div className="mt-6 rounded-3xl overflow-hidden border border-cream/10 grid md:grid-cols-[0.9fr_1.1fr]">
            <div className="frame rounded-none min-h-[320px] md:min-h-full">
              <img src="/photos/chairs-tall.jpg" alt="A row of classic barber chairs under warm pendant lights" />
            </div>
            <div className="p-8 sm:p-10 bg-cream/5">
              <span className="chip bg-gold/20 text-gold-light mb-4">Fair for everyone</span>
              <h3 className="text-4xl sm:text-5xl mb-4">THE R30 KEEPS IT REAL</h3>
              <p className="text-cream/70 mb-5">
                The deposit means the chair is actually held for you. No show and the R30 is
                forfeited and you drop out of the queue - but you can still reschedule within <b className="text-cream">3 days</b>.
              </p>
              <ul className="space-y-3 text-sm">
                {['Running late? Reschedule yourself at the 15-minute mark.',
                  'Reminders by email at 60, 30 and 15 minutes.',
                  'Miss it? Rebook within 3 days with a fresh deposit.'].map((t) => (
                  <li key={t} className="flex items-start gap-3">
                    <span className="grid place-items-center w-6 h-6 rounded-full bg-gold/20 text-gold-light shrink-0 mt-0.5">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-cream/80">{t}</span>
                  </li>
                ))}
              </ul>
              <Link to="/book" className="btn-gold mt-7">Book your cut <ArrowRight className="w-4 h-4" /></Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
