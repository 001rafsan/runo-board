// RUNO Borolok (বড়লোক): buy towns of Bangladesh, build houses, collect rent. Pure rules: no screen, no network.
// 28 squares round the board, two dice; the last player who is not broke, or the richest when the rounds run out, wins.
export const SQ = [
  { k: 'go', name: 'শুরু' },
  { k: 'p', g: 0, name: 'পঞ্চগড়', price: 60 }, { k: 'p', g: 0, name: 'ঠাকুরগাঁও', price: 60 }, { k: 'luck', name: 'ভাগ্য' }, { k: 'p', g: 0, name: 'দিনাজপুর', price: 80 },
  { k: 'p', g: 1, name: 'রংপুর', price: 100 }, { k: 'p', g: 1, name: 'বগুড়া', price: 100 },
  { k: 'jail', name: 'জেলখানা' },
  { k: 'p', g: 1, name: 'রাজশাহী', price: 120 }, { k: 't', name: 'কমলাপুর স্টেশন', price: 200 }, { k: 'p', g: 2, name: 'খুলনা', price: 140 }, { k: 'p', g: 2, name: 'যশোর', price: 140 },
  { k: 'tax', name: 'আয়কর', fee: 100 }, { k: 'p', g: 2, name: 'বরিশাল', price: 160 },
  { k: 'rest', name: 'চা বিরতি' },
  { k: 'p', g: 3, name: 'ময়মনসিংহ', price: 180 }, { k: 'p', g: 3, name: 'সিলেট', price: 180 }, { k: 'luck', name: 'ভাগ্য' }, { k: 'p', g: 3, name: 'কুমিল্লা', price: 200 },
  { k: 'p', g: 4, name: 'নোয়াখালী', price: 220 }, { k: 'p', g: 4, name: 'চাঁদপুর', price: 220 },
  { k: 'gojail', name: 'জেলে যাও' },
  { k: 'p', g: 4, name: 'কক্সবাজার', price: 240 }, { k: 't', name: 'সদরঘাট', price: 200 }, { k: 'p', g: 5, name: 'চট্টগ্রাম', price: 280 },
  { k: 'tax', name: 'বিলাস কর', fee: 150 }, { k: 'p', g: 5, name: 'গুলশান', price: 320 }, { k: 'p', g: 5, name: 'ধানমন্ডি', price: 350 },
];
export const N = SQ.length, JAIL = 7, HOUSE = [50, 50, 100, 100, 150, 150], RENT = [1, 5, 12, 25, 40];
export const GROUPS = [0, 1, 2, 3, 4, 5].map(g => SQ.map((s, i) => s.g === g ? i : -1).filter(i => i >= 0));
const LUCK = [
  ['লটারি জিতেছো! ৳১০০ পাও', g => ({ money: 100 })], ['ট্রাফিক জরিমানা ৳৫০', g => ({ money: -50 })], ['সোজা শুরুতে যাও, ৳২০০ পাও', g => ({ to: 0 })],
  ['তিন ঘর পিছিয়ে যাও', g => ({ back: 3 })], ['সোজা জেলে যাও', g => ({ jail: true })], ['জন্মদিন! সবাই তোমাকে ৳২৫ দেয়', g => ({ each: 25 })],
  ['বাড়ি মেরামত: প্রতি বাড়ি ৳২৫', g => ({ repair: 25 })], ['ব্যাংকের ভুল, ৳১৫০ তোমার', g => ({ money: 150 })], ['কক্সবাজারে বেড়াতে যাও', g => ({ to: 22 })],
  ['ডাক্তারের বিল ৳৭৫', g => ({ money: -75 })],
];
export function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export class Game {
  constructor({ n = 4, rnd = Math.random, rules = 'classic' } = {}) {
    n = Math.max(2, Math.min(4, n | 0 || 4)); const quick = rules === 'quick';
    Object.assign(this, { n, rnd, rules, rounds: quick ? 12 : 25, round: 1, over: false, winner: -1, winners: [], gained: 0, prize: 0, phase: 'roll', turn: Math.floor(rnd() * n),
      die: 0, die2: 0, doubles: 0, money: Array(n).fill(quick ? 1000 : 1500), pos: Array(n).fill(0), jail: Array(n).fill(0), out: Array(n).fill(false),
      own: Array(N).fill(-1), houses: Array(N).fill(0), last: null });
  }
  full(g, p) { return GROUPS[g].every(i => this.own[i] === p); }
  rent(i) {
    const s = SQ[i], o = this.own[i]; if (o < 0) return 0;
    if (s.k === 't') return 50 * SQ.filter((x, j) => x.k === 't' && this.own[j] === o).length;
    const base = Math.round(s.price / 10); return this.houses[i] ? base * RENT[this.houses[i]] : base * (this.full(s.g, o) ? 2 : 1);
  }
  worth(p) { return this.money[p] + SQ.reduce((a, s, i) => this.own[i] === p ? a + s.price + (this.houses[i] ? this.houses[i] * HOUSE[s.g] : 0) : a, 0); }
  buildable(p) { // squares where a house can go now: a full group, evenly built, money in hand
    if (this.phase !== 'roll' || p !== this.turn || this.jail[p]) return [];
    return SQ.map((s, i) => i).filter(i => { const s = SQ[i]; if (s.k !== 'p' || this.own[i] !== p || !this.full(s.g, p) || this.houses[i] >= 4 || this.money[p] < HOUSE[s.g]) return false; return GROUPS[s.g].every(j => this.houses[j] >= this.houses[i]); });
  }
  alive() { return this.out.reduce((a, o, i) => o ? a : [...a, i], []); }
  next() {
    let q = this.turn; do q = (q + 1) % this.n; while (this.out[q]);
    if (q <= this.turn) this.round++;
    this.turn = q; this.phase = 'roll'; this.doubles = 0;
    if (this.round > this.rounds) this.finish();
  }
  finish(ws) {
    if (!ws) { const al = this.alive(), m = Math.max(...al.map(p => this.worth(p))); ws = al.filter(p => this.worth(p) === m); }
    this.phase = 'over'; this.over = true; this.winners = ws; this.winner = ws[0]; this.turn = this.winner;
    this.gained = Math.round(this.worth(this.winner) / 20); this.prize = Math.max(20, this.gained);
  }
  pay(p, amt, to = -1, res) { // money changes hands; a debt sells houses, then land, then breaks you
    this.money[p] -= amt; if (to >= 0) this.money[to] += amt;
    if (this.money[p] >= 0) return;
    for (const i of SQ.map((s, j) => j).filter(j => this.own[j] === p && this.houses[j]).sort((a, b) => HOUSE[SQ[a].g] - HOUSE[SQ[b].g])) { while (this.houses[i] && this.money[p] < 0) { this.houses[i]--; this.money[p] += HOUSE[SQ[i].g] / 2; res.sold = (res.sold || 0) + 1; } }
    for (const i of SQ.map((s, j) => j).filter(j => this.own[j] === p).sort((a, b) => SQ[a].price - SQ[b].price)) { if (this.money[p] >= 0) break; this.own[i] = -1; this.money[p] += SQ[i].price / 2; res.lost = [...(res.lost || []), i]; }
    if (this.money[p] < 0) { this.out[p] = true; res.broke = p; this.money[p] = 0; SQ.forEach((s, i) => { if (this.own[i] === p) { this.own[i] = -1; this.houses[i] = 0; } }); }
  }
  land(p, res) { // what the square under seat p does
    const i = this.pos[p], s = SQ[i];
    if (s.k === 'p' || s.k === 't') {
      const o = this.own[i];
      if (o < 0) { if (this.money[p] >= s.price) { this.phase = 'buy'; res.offer = i; } }
      else if (o !== p && !this.out[o]) { const r = this.rent(i); res.rent = { to: o, amt: r }; this.pay(p, r, o, res); }
    } else if (s.k === 'tax') { res.tax = s.fee; this.pay(p, s.fee, -1, res); }
    else if (s.k === 'gojail') { this.toJail(p, res); }
    else if (s.k === 'luck') {
      const k = Math.floor(this.rnd() * LUCK.length), [text, f] = LUCK[k], e = f(this); res.luck = { k, text };
      if (e.money) { if (e.money > 0) this.money[p] += e.money; else this.pay(p, -e.money, -1, res); }
      if (e.each) this.alive().forEach(q => { if (q !== p) this.pay(q, e.each, p, res); });
      if (e.repair) this.pay(p, e.repair * SQ.reduce((a, x, j) => this.own[j] === p ? a + this.houses[j] : a, 0), -1, res);
      if (e.jail) this.toJail(p, res);
      if (e.to !== undefined) { if (e.to < this.pos[p]) { this.money[p] += 200; res.passGo = true; } res.jump = { from: this.pos[p], to: e.to }; this.pos[p] = e.to; if (e.to) this.land(p, res); }
      if (e.back) { res.jump = { from: this.pos[p], to: (this.pos[p] - e.back + N) % N }; this.pos[p] = res.jump.to; this.land(p, res); }
    }
  }
  toJail(p, res) { this.pos[p] = JAIL; this.jail[p] = 1; res.jailed = true; this.doubles = 0; }
  roll(p, d1, d2) {
    if (this.over || p !== this.turn || this.phase !== 'roll') return false;
    d1 ??= 1 + Math.floor(this.rnd() * 6); d2 ??= 1 + Math.floor(this.rnd() * 6);
    this.die = d1; this.die2 = d2; const dbl = d1 === d2, res = { die: d1, die2: d2, dbl, from: this.pos[p] };
    if (this.jail[p]) {
      if (!dbl && this.jail[p] < 3) { this.jail[p]++; res.stay = true; this.last = { p, ...res }; this.next(); return res; }
      if (!dbl) { this.pay(p, 50, -1, res); res.fine = 50; } this.jail[p] = 0; res.free = true;
    } else if (dbl && ++this.doubles === 3) { this.toJail(p, res); res.three = true; this.last = { p, ...res }; this.next(); return res; }
    if (!this.out[p]) {
      const to = (this.pos[p] + d1 + d2) % N; if (to < this.pos[p]) { this.money[p] += 200; res.passGo = true; }
      this.pos[p] = to; res.to = to; this.land(p, res);
    }
    this.rollAgain = res.dbl && !res.jailed && !res.free; this.last = { p, ...res }; this.after(p, res); return res;
  }
  after(p, res) { // end of a move: buy decision pending, another roll on doubles, or the next player
    if (this.alive().length === 1) return this.finish(this.alive());
    if (this.phase === 'buy') return;
    if (res.dbl && !res.jailed && !res.free && !this.out[p] && !this.jail[p]) { this.phase = 'roll'; res.again = true; return; }
    this.next();
  }
  buy(p, yes) {
    if (this.phase !== 'buy' || p !== this.turn) return false;
    const i = this.pos[p], s = SQ[i], res = { sq: i, bought: false };
    if (yes) { if (this.money[p] < s.price || this.own[i] >= 0) return false; this.money[p] -= s.price; this.own[i] = p; res.bought = true; res.full = s.g !== undefined && this.full(s.g, p); }
    this.phase = 'roll'; this.last = { p, ...res }; this.after(p, { dbl: this.rollAgain }); return res;
  }
  build(p, i) {
    if (!this.buildable(p).includes(i)) return false;
    this.money[p] -= HOUSE[SQ[i].g]; this.houses[i]++; const res = { sq: i, houses: this.houses[i] }; this.last = { p, ...res }; return res;
  }
  bail(p) { if (this.phase !== 'roll' || p !== this.turn || !this.jail[p] || this.money[p] < 50) return false; this.money[p] -= 50; this.jail[p] = 0; this.last = { p, bail: true }; return { bail: true }; }
  snapshot() { const { rnd, ...s } = this; return JSON.parse(JSON.stringify(s)); }
  static fromSnapshot(s, rnd = Math.random) { const g = Object.create(Game.prototype); Object.assign(g, JSON.parse(JSON.stringify(s)), { rnd }); return g; }
}
export const viewFor = g => g.snapshot();
export const adopt = s => Game.fromSnapshot(s);
export function legal(g, p) {
  if (g.over || p !== g.turn) return [];
  if (g.phase === 'buy') return [{ t: 'buy' }, { t: 'skip' }];
  return [{ t: 'roll' }, ...(g.jail[p] && g.money[p] >= 50 ? [{ t: 'bail' }] : []), ...g.buildable(p).map(s => ({ t: 'build', s }))];
}
export function think(g, rnd = Math.random) {
  if (g.over) return null; const p = g.turn;
  if (g.phase === 'buy') { const i = g.pos[p], s = SQ[i], completes = s.g !== undefined && GROUPS[s.g].every(j => j === i || g.own[j] === p); return { t: g.money[p] - s.price >= (completes ? 0 : 120 + rnd() * 80) ? 'buy' : 'skip' }; }
  const b = g.buildable(p).filter(i => g.money[p] - HOUSE[SQ[i].g] > 250).sort((a, c) => SQ[c].price - SQ[a].price);
  if (b.length) return { t: 'build', s: b[0] };
  if (g.jail[p] && g.money[p] > 400) return { t: 'bail' };
  return { t: 'roll' };
}
export function applyMove(g, p, a) {
  if (!a || typeof a.t !== 'string') return false;
  if (a.t === 'roll') return g.roll(p); if (a.t === 'buy') return g.buy(p, true); if (a.t === 'skip') return g.buy(p, false);
  if (a.t === 'build') return g.build(p, a.s); if (a.t === 'bail') return g.bail(p);
  return false;
}
export function sanitize(m) { const t = String(m?.t || ''); if (['roll', 'buy', 'skip', 'bail'].includes(t)) return { t }; if (t === 'build') return { t, s: m.s | 0 }; return null; }
export function waitFor(g, a, res) {
  if (a.t === 'deal') return 1500; if (a.t !== 'roll') return 700;
  const steps = res?.to !== undefined ? (res.to - res.from + N) % N : 0; return 1100 + steps * 170 + (res?.luck ? 1400 : 0) + (res?.rent ? 700 : 0) + (res?.jailed ? 900 : 0);
}
export const GAME = { id: 'borolok', min: 2, max: 4, modes: [2, 3, 4], mode: 4 };
export const VARIANTS = ['classic', 'quick'];
export const create = ({ n, rnd, rules }) => new Game({ n, rnd, rules });
