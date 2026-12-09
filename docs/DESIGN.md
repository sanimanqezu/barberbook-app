# BarberBook — Design

A two-sided barbershop booking product. Customers book and pay a deposit online and watch their place in the live queue; the shop manages the day from a dashboard. Built MERN (MongoDB · Express · React · Node, TypeScript), reusing the portfolio-api for email + payments.

## Intent / why
Give a barbershop a real booking system that cuts no-shows (upfront deposit), keeps customers informed (queue position + timed reminders), and lets them self-serve — while the manager keeps full control. Also a flagship portfolio piece: covers the junior-dev job stack (React/Express/Mongo/TS) and shows integration with an existing service.

## Decisions (locked)
- **Deposit:** R30 flat, paid on booking, **forfeited on no-show**.
- **Customer auth:** last 5 digits of phone (fast, low-security by design) + **rate limiting** on attempts.
- **Manager auth:** separate password login (env/admin), not phone-based.
- **Email + Payments:** reuse **portfolio-api** via a thin, API-key-secured **bridge** (Option 2):
  - `POST /integrations/email` → `EmailService.send`
  - `POST /integrations/payments/initialize` → `PaymentGateway.initialize`
  - `GET  /integrations/payments/verify/{ref}` → `PaymentGateway.verify`
  - Node side has an **IntegrationClient** with a **dev-stub fallback** (console email + simulated payment) so BarberBook runs without the Spring monolith up; real bridge used when `INTEGRATION_URL` + `INTEGRATION_API_KEY` are set.
- **Reminders:** background `node-cron` worker, runs each minute, emails at **T-60 / T-30 / T-15 min**, each marked sent (no double-send).
- **Reschedule:** at **T-15 min** the customer may reschedule.
- **No-show:** miss the slot → status `No-show`, deposit forfeited, **removed from the active queue**, may **reschedule within 3 days**; after 3 days the booking lapses.
- **Queue:** today's `Booked` appointments ordered by time; customer sees position + rough wait.

## Services (SA cut menu — seeded, manager-editable)
Chiskop R60 · Fade R90 · Low/High Fade R100 · Skin Fade R120 · Taper Fade R100 · Buzz Cut R70 · Line-up R40 · Beard Trim R50 · Beard + Line-up R80 · Fade + Beard R140 · Fade + Shave R150 · Afro Shape-up R90 · Sponge Twists R120 · Dreadlock Retwist R150 · Kids Cut R60 · Patterns +R50 · Colour +R80.

## Data model (Mongo)
- **Service**: name, price, durationMin, category, active.
- **Client**: fullName, phone (unique), email, phonePinLast5 (derived), noShowCount, excludedUntil, timestamps.
- **Appointment**: client ref, service (name+price snapshot), barber, date, status (`Pending-Payment`|`Booked`|`Completed`|`No-show`|`Cancelled`|`Rescheduled`), deposit {amount, status, reference}, reminders {sent60, sent30, sent15}, rescheduleOf ref, timestamps.

## Approaches considered
1. **Fold BarberBook into portfolio-api (Spring module).** Cleanest reuse but drops Express/Mongo — loses the job-stack fit. Rejected.
2. **Keep MERN, reuse via secured bridge.** ✅ Chosen — keeps the stack the jobs want and reuses real Brevo+Paystack.
3. Re-implement Brevo/Paystack in Node. Rejected — duplicates working code, two places to maintain keys.

## Frontend direction
Art-directed SA-barbershop brand, not a generic admin UI:
- Vintage-barber-meets-editorial: barber-pole motifs, bold display type, charcoal + amber + cream, subtle grain, **custom SVG illustrations** (clippers, comb, chair, fade icons).
- **Customer site:** animated hero, illustrated service cards, stepped booking (pick → pay → queue ticket), live "queue ticket" screen.
- **Manager dashboard:** clean, confident back-office.
- Built with the frontend-design discipline to avoid the templated look.

## Build phases
1. Backend data model + SA service seed.
2. IntegrationClient (email + payment) with dev-stub fallback.
3. Customer auth (last-5-phone) + rate limit; manager auth.
4. Booking flow + R30 Paystack deposit + verify + queue position.
5. Reminders worker + reschedule window + no-show/3-day/queue-exclusion.
6. Manager side (walk-ins, mark complete/no-show, manage services).
7. Creative frontend (customer + manager).
8. portfolio-api bridge (Java controller + API key) — reviewed & committed by Sanele.
