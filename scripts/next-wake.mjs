// Tells .github/workflows/clock.yml what to do now. Times only (times.json, Saudi time, UTC+3 all year).
//   fire=true       a wake-up time has come since the previous look: the clock starts the robot
//   wait=wait-60    the environment whose timer holds the next round (its number is the minutes)
//   (no wait)       the publishing year is over: the clock stops
import fs from 'node:fs';

const ROOMS = [1440, 480, 160, 60, 20, 5, 1]; // minutes; the repository has one environment for each, named wait-<minutes>
const T = JSON.parse(fs.readFileSync(process.env.TIMES || 'times.json', 'utf8'));
const now = process.env.NOW ? Date.parse(process.env.NOW) : Date.now();
// the previous round's look; a chain that starts again (by hand, GitHub's timer) looks 20 minutes back
const after = Number(process.env.AFTER || 0) > 0 ? Number(process.env.AFTER) * 1000 : now - 20 * 60e3;

const addDays = (d, k) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + k); return x.toISOString().slice(0, 10); };
const saudiDay = (ms) => new Date(ms + 3 * 3600e3).toISOString().slice(0, 10);
const saudiTime = (ms) => new Date(ms + 3 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');
function wakes(date) {
  if (date < T.first || date > T.last) return [];
  const list = date >= T.ramadan.from && date <= T.ramadan.to ? T.ramadan.times : T.normal;
  return list.map((hm) => Date.parse(`${date}T${hm}:00${T.tz}`));
}

// one-off wake-ups outside the year's times ("YYYY-MM-DD HH:MM", Saudi time), e.g. a few extra reels
const once = (T.once || []).map((s) => Date.parse(`${s.replace(' ', 'T')}:00${T.tz}`)).filter((w) => !Number.isNaN(w));

const today = saudiDay(now);
const all = [-1, 0, 1, 2].flatMap((k) => wakes(addDays(today, k))).concat(once).sort((a, b) => a - b);
const fire = all.some((w) => w > after && w <= now);
let next = all.find((w) => w > now);
if (!next && today < T.first) next = wakes(T.first)[0];       // before the year: wait for its first wake-up
const left = next ? (next - now) / 60e3 : 0;
const room = next ? ROOMS.find((m) => m <= left) || 1 : 0;

const out = { fire, wait: room ? `wait-${room}` : '', minutes: room, looked: Math.floor(now / 1000), next: next ? saudiTime(next) : '' };
if (process.env.GITHUB_OUTPUT) for (const [k, v] of Object.entries(out)) fs.appendFileSync(process.env.GITHUB_OUTPUT, `${k}=${v}\n`);
console.log(`${fire ? 'A wake-up time has come: the robot starts now.' : 'Nothing to start now.'} ${next ? `Next wake-up ${saudiTime(next)} Saudi time, in ${Math.round(left)} minutes.` : 'No more wake-ups: the year is over.'}`, out);
