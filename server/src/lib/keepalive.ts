// Daytime-only peer pinger. BarberBook pings its peer backends' /api/ping during
// working hours so the three free-tier Render services stay warm 09:00-17:00 and
// cold after, fitting the 750h/month cap. A sleeping peer is woken by the external
// windowed pinger; this reinforces the mesh while a service is already awake.
// Mirrors voice-tool's keepalive.py so all three backends share one behaviour.

const INTERVAL_MS = 13 * 60 * 1000;

export function parseWindow(window: string): [number, number] | null {
  const m = /^\s*(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})\s*$/.exec(window || '');
  if (!m) return null;
  const [sh, sm, eh, em] = m.slice(1, 5).map(Number);
  if (sh > 23 || eh > 23 || sm > 59 || em > 59) return null;
  return [sh * 60 + sm, eh * 60 + em];
}

/** Minutes since midnight in the given IANA timezone. */
export function minutesInTz(now: Date, tz: string): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: tz,
    hourCycle: 'h23',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(now);
  const h = Number(parts.find((p) => p.type === 'hour')?.value);
  const mi = Number(parts.find((p) => p.type === 'minute')?.value);
  return h * 60 + mi;
}

/** True if now (in tz) is in [start, end); malformed window -> false. Handles midnight wrap. */
export function inWindow(now: Date, window: string, tz: string): boolean {
  const parsed = parseWindow(window);
  if (!parsed) return false;
  const [start, end] = parsed;
  let t: number;
  try {
    t = minutesInTz(now, tz);
  } catch {
    return false; // unknown timezone
  }
  return start <= end ? t >= start && t < end : t >= start || t < end;
}

export function parsePeers(raw: string | undefined): string[] {
  return (raw || '').split(',').map((s) => s.trim()).filter(Boolean);
}

async function pingPeer(peer: string): Promise<void> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 10000);
  try {
    await fetch(peer.replace(/\/+$/, '') + '/api/ping', { signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

export function startKeepAlive(env: NodeJS.ProcessEnv = process.env): void {
  const peers = parsePeers(env.KEEPALIVE_PEERS);
  if (peers.length === 0) return;
  const window = env.KEEPALIVE_WINDOW || '09:00-17:00';
  const tz = env.KEEPALIVE_TZ || 'Africa/Johannesburg';
  const tick = async () => {
    if (!inWindow(new Date(), window, tz)) return;
    for (const p of peers) {
      try {
        await pingPeer(p);
      } catch {
        /* a down peer never stops the others */
      }
    }
  };
  void tick();
  setInterval(() => void tick(), INTERVAL_MS);
  console.log(`⏰ Keep-alive started (${window} ${tz}, ${peers.length} peer(s))`);
}
