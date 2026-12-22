// What Borolok shows around the table: money, land, the dice button, buy and build buttons, a card for the square you are on
import { SQ, HOUSE, GROUPS, legal } from './engine.js';
import { SEAT, GC } from './board.js';
const bn = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]), tk = n => '৳' + bn(n);
const lands = (G, p) => G.own.filter(o => o === p).length;
function deed(G, i) {
  const s = SQ[i]; if (!s.price) return `<h4>${s.name}</h4>`;
  const o = G.own[i], base = Math.round(s.price / 10);
  const rent = s.k === 't' ? 'ভাড়া ৳৫০, দুটো স্টেশন থাকলে ৳১০০' : `ভাড়া ${tk(base)} · পুরো রঙ ${tk(base * 2)}<br>বাড়ি ১/২/৩/৪: ${[5, 12, 25, 40].map(k => tk(base * k)).join(' / ')}<br>বাড়ির দাম ${tk(HOUSE[s.g])}`;
  return `<h4 style="border-left:10px solid ${s.g !== undefined ? GC[s.g] : '#888'};padding-left:8px">${s.name}</h4>দাম <b>${tk(s.price)}</b>${o >= 0 ? ' · মালিক আছে' : ''}<br>${rent}`;
}
export default {
  dice: true,
  badge: (G, p) => G.out[p] ? '✕' : tk(G.money[p]),
  made: (G, p) => G.money[p] >= 2000,
  color: (G, p) => SEAT[p],
  status(G, p, me, on) { if (G.out[p]) return 'দেউলিয়া'; if (G.jail[p]) return 'জেলে'; if (on) return 'চালছে'; return `${bn(lands(G, p))}টা জমি`; },
  score(G, name, me) {
    const mine = SQ.map((s, i) => i).filter(i => G.own[i] === me);
    return `<b>রাউন্ড ${bn(Math.min(G.round, G.rounds))}/${bn(G.rounds)}</b> · তোমার ${tk(G.money[me])}<br>জমি: ${mine.length ? mine.map(i => `<span style="color:${SQ[i].g !== undefined ? GC[SQ[i].g] : '#ccc'}">${SQ[i].name}${G.houses[i] ? ' ' + '🏠'.repeat(G.houses[i]) : ''}</span>`).join(', ') : 'এখনো নেই'}`;
  },
  buttons(G, me, mine) {
    if (G.over || G.turn !== me) return [{ label: 'ছক্কা চালো', a: { t: 'roll' }, off: true }];
    if (G.phase === 'buy') { const s = SQ[G.pos[me]]; return [{ label: `কিনে নাও ${tk(s.price)}`, a: { t: 'buy' }, cls: 'green' }, { label: 'বাদ দাও', a: { t: 'skip' }, cls: 'alt' }]; }
    const b = [{ label: 'ছক্কা চালো', a: { t: 'roll' } }];
    if (G.jail[me] && G.money[me] >= 50) b.push({ label: '৳৫০ দিয়ে জেল থেকে বের হও', a: { t: 'bail' }, cls: 'blue' });
    for (const i of G.buildable(me).slice(0, 4)) b.push({ label: `বাড়ি: ${SQ[i].name} ${tk(HOUSE[SQ[i].g])}`, a: { t: 'build', s: i }, cls: 'green' });
    return b;
  },
  info(G, me) { const p = G.phase === 'buy' ? G.turn : G.last?.p ?? -1; if (p < 0 || G.over || !SQ[G.pos[p]].price) return null; return deed(G, G.pos[p]); },
  botWait: G => G.phase === 'buy' ? 900 : 700,
  why: () => 'এই চাল এখন দেওয়া যায় না',
  async show(ctx, p, a, res) {
    const { sfx } = ctx; if (!res) return;
    if (a.t === 'buy' && res.bought) { sfx.special(); ctx.say(p, `${SQ[res.sq].name} কিনলাম!`, 'joy'); if (res.full) ctx.toast(`${ctx.name(p)} পুরো রঙ পেয়ে গেছে, ভাড়া দ্বিগুণ!`, 2600); return; }
    if (a.t === 'skip') { ctx.say(p, 'থাক, কিনব না'); return; }
    if (a.t === 'build') { sfx.play(); ctx.say(p, `${SQ[res.sq].name}-এ বাড়ি!`, 'joy'); return; }
    if (a.t === 'bail') { sfx.tick(); ctx.say(p, '৳৫০ দিয়ে ছাড়া পেলাম'); return; }
    if (res.stay) { ctx.say(p, 'জোড়া ওঠেনি, জেলেই থাকলাম', 'cry'); return; }
    if (res.free) ctx.say(p, res.fine ? '৳৫০ জরিমানা দিয়ে বের হলাম' : 'জোড়া! জেল থেকে বের হলাম', 'joy');
    if (res.passGo) { sfx.uno(); ctx.say(p, 'শুরু পার হলাম, +৳২০০', 'joy'); }
    if (res.luck) { sfx.special(); ctx.toast(`ভাগ্য: ${res.luck.text}`, 2800); }
    if (res.rent) { sfx.hit(1); ctx.say(p, `ভাড়া ${tk(res.rent.amt)} দিলাম`, 'cry'); ctx.act(res.rent.to, 'joy', .8); }
    if (res.tax) ctx.say(p, `কর দিলাম ${tk(res.tax)}`, 'cry');
    if (res.jailed) { sfx.boom(); ctx.burst('জেলে!', '#ff5a6e'); ctx.act(p, 'cry', 1.2); }
    if (res.again) ctx.say(p, 'জোড়া! আবার চালব', 'joy');
    if (res.broke !== undefined) { ctx.burst('দেউলিয়া!', '#ff5a6e'); ctx.act(res.broke, 'cry', 2); }
    await ctx.sleep(300);
  },
  end(G, me, name) {
    const rows = [...Array(G.n).keys()].sort((a, b) => G.worth(b) - G.worth(a)).map(p => [p, G.out[p] ? 'দেউলিয়া' : tk(G.worth(p)), `${bn(lands(G, p))}টা জমি`]);
    return { rows, goal: G.alive().length === 1 ? 'বাকি সবাই দেউলিয়া' : 'রাউন্ড শেষে যার সম্পত্তি সবচেয়ে বেশি' };
  },
};
