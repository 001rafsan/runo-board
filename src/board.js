// The Borolok board on the table: 28 squares of towns, stations, luck and jail round a painted middle,
// pawns that walk square by square, owner flags, little houses and two dice.
import { THREE, PI, V, INK, lights, slab, piece, recolor, clock, hop, pulse, boardRoot, inkText, star, die as makeDie, hit, toScreen } from './kit3d.js';
import { SQ, N, JAIL } from './engine.js';

export const SEAT = ['#e5233a', '#21a447', '#f6c915', '#1f78e0'];
export const GC = ['#8a5a3c', '#5bc0eb', '#d94f9a', '#f08a24', '#e5233a', '#1f5fd0'];
const SIZE = 6.5, CELLS = 8, C = SIZE / CELLS;
// square i -> grid cell (col, row) on an 8 x 8 ring; 0 is the bottom right corner, play goes clockwise
export function cell(i) { i %= N; if (i <= 7) return [7 - i, 7]; if (i <= 14) return [0, 14 - i]; if (i <= 21) return [i - 14, 0]; return [7, i - 21]; }
const side = i => (i % N) < 7 ? 0 : i < 14 ? 1 : i < 21 ? 2 : 3; // which edge, for text direction
const bn = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);

function paint(g, w) {
  const c = w / CELLS; g.fillStyle = '#d8f0dc'; g.fillRect(0, 0, w, w);
  // the middle
  const mid = g.createRadialGradient(w / 2, w / 2, 20, w / 2, w / 2, w * .45); mid.addColorStop(0, '#2b8a4a'); mid.addColorStop(1, '#17603a');
  g.fillStyle = mid; g.fillRect(c, c, w - 2 * c, w - 2 * c);
  g.save(); g.translate(w / 2, w / 2); g.rotate(-.12);
  inkText(g, 'RUNO', 0, -c * .75, c * 1.05, '#fff06a'); inkText(g, 'বড়লোক', 0, c * .35, c * .95, '#fff', '"Anek Bangla","Hind Siliguri",sans-serif');
  g.restore();
  for (const [x, y, t, col] of [[w * .3, w * .7, 'ভাগ্য', '#ffcf3a'], [w * .7, w * .3, 'ভাগ্য', '#ffcf3a']]) { g.save(); g.translate(x, y); g.rotate(-.5); g.beginPath(); g.roundRect(-c * .55, -c * .8, c * 1.1, c * 1.6, 14); g.fillStyle = col; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); inkText(g, '?', 0, -c * .1, c * .8, '#fff'); g.font = `700 ${c * .2}px "Anek Bangla",sans-serif`; g.fillStyle = INK; g.textAlign = 'center'; g.fillText(t, 0, c * .55); g.restore(); }
  SQ.forEach((s, i) => {
    const [cx, cy] = cell(i), x = cx * c, y = cy * c, sd = side(i);
    g.save(); g.fillStyle = s.k === 'go' ? '#ffe14a' : s.k === 'jail' ? '#ffb36b' : s.k === 'gojail' ? '#ff8a8a' : s.k === 'rest' ? '#9be3ff' : '#fffaf0'; g.fillRect(x, y, c, c);
    g.lineWidth = 5; g.strokeStyle = INK; g.strokeRect(x, y, c, c);
    g.translate(x + c / 2, y + c / 2); g.rotate([0, PI / 2, PI, -PI / 2][sd]); // text faces the outside edge
    if (s.k === 'p') { g.fillStyle = GC[s.g]; g.fillRect(-c / 2 + 3, -c / 2 + 3, c - 6, c * .24); g.strokeRect(-c / 2 + 3, -c / 2 + 3, c - 6, c * .24); }
    if (s.k === 't') { g.font = `${c * .34}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = INK; g.fillText(i === 9 ? '🚆' : '⛴️', 0, -c * .16); }
    if (s.k === 'luck') { g.font = `700 ${c * .5}px "Lilita One",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#e0561a'; g.fillText('?', 0, -c * .12); }
    if (s.k === 'tax') { g.font = `700 ${c * .3}px "Lilita One",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = INK; g.fillText('৳', 0, -c * .14); }
    if (s.k === 'go') { inkText(g, 'GO', 0, -c * .08, c * .36, '#e5233a'); g.font = `700 ${c * .13}px "Anek Bangla",sans-serif`; g.fillStyle = INK; g.textAlign = 'center'; g.fillText('পার হলে ৳২০০', 0, c * .3); }
    if (s.k === 'jail') { g.strokeStyle = INK; g.lineWidth = 5; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(k * c * .12, -c * .32); g.lineTo(k * c * .12, c * .05); g.stroke(); } }
    if (s.k === 'gojail') { g.font = `${c * .34}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('👮', 0, -c * .12); }
    if (s.k === 'rest') { g.font = `${c * .34}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('☕', 0, -c * .12); }
    g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle';
    const fs = s.name.length > 8 ? c * .13 : c * .16; g.font = `700 ${fs}px "Anek Bangla","Hind Siliguri",sans-serif`;
    if (s.k !== 'go') g.fillText(s.name, 0, s.k === 'p' ? c * .06 : c * .2);
    if (s.price) { g.font = `600 ${c * .15}px "Anek Bangla",sans-serif`; g.fillText('৳' + bn(s.price), 0, c * .33); }
    if (s.fee) { g.font = `600 ${c * .15}px "Anek Bangla",sans-serif`; g.fillText('৳' + bn(s.fee), 0, c * .36); }
    g.restore();
  });
  g.lineWidth = 10; g.strokeStyle = INK; g.strokeRect(5, 5, w - 10, w - 10); g.strokeRect(c, c, w - 2 * c, w - 2 * c);
}

export function createBoard({ scene, camera }) {
  lights(scene);
  const root = boardRoot(scene, .35), K = clock(), B = slab(root, SIZE, SIZE, paint, { px: 2048 });
  const center = i => { const [cx, cy] = cell(i); return B.at((cx + .5) / CELLS, (cy + .5) / CELLS, 0); };
  // where pawn k of n on square i stands
  const spotOf = (i, k, n) => { const p = center(i), [cx, cy] = cell(i), sd = side(i), out = [[0, .16], [-.16, 0], [0, -.16], [.16, 0]][sd]; p.x += out[0] + (n > 1 ? (k - (n - 1) / 2) * .17 : 0) * (sd % 2 ? 0 : 1); p.z += out[1] + (n > 1 ? (k - (n - 1) / 2) * .17 : 0) * (sd % 2 ? 1 : 0); return p; };
  const pawns = [], flags = [], houses = [];
  const d1 = makeDie(root, K, { size: .36 }), d2 = makeDie(root, K, { size: .36 }); d1.mesh.position.set(-.4, .45, 1.25); d2.mesh.position.set(.4, .45, 1.25);
  let state = null;
  function placePawns(G) {
    const at = new Map(); G.pos.forEach((i, p) => { if (!G.out[p]) at.set(i, [...(at.get(i) || []), p]); });
    G.pos.forEach((i, p) => { const o = pawns[p]; if (!o) return; o.visible = !G.out[p]; if (G.out[p]) return; const l = at.get(i); o.position.copy(spotOf(i, l.indexOf(p), l.length)); o.scale.setScalar(l.length > 2 ? .62 : .75); });
  }
  function marks(G) { // owner flags and houses
    SQ.forEach((s, i) => {
      const o = G.own[i]; let f = flags[i];
      if (o >= 0) { if (!f) { f = flags[i] = piece(SEAT[o], 'disc', { scale: .42 }); root.add(f); } f.visible = true; recolor(f, SEAT[o]); const p = center(i), sd = side(i), off = [[0, -.27], [.27, 0], [0, .27], [-.27, 0]][sd]; f.position.set(p.x + off[0] + (sd % 2 ? 0 : .24), p.y, p.z + off[1] + (sd % 2 ? .24 : 0)); }
      else if (f) f.visible = false;
      const hs = houses[i] ??= [];
      for (let k = 0; k < 4; k++) {
        if (k < G.houses[i]) { if (!hs[k]) { hs[k] = piece('#2fbf5a', 'house', { scale: .55 }); root.add(hs[k]); } const p = center(i), sd = side(i), off = [[0, -.27], [.27, 0], [0, .27], [-.27, 0]][sd], t = (k - 1.5) * .13;
          hs[k].visible = true; hs[k].position.set(p.x + off[0] + (sd % 2 ? 0 : t - .08), p.y, p.z + off[1] + (sd % 2 ? t - .08 : 0)); }
        else if (hs[k]) hs[k].visible = false;
      }
    });
  }
  async function walk(p, from, to) {
    const o = pawns[p]; let i = from;
    while (i !== to) { i = (i + 1) % N; await hop(K, o, spotOf(i, 0, 1), { dur: .15, h: .3 }); }
  }
  async function jump(p, to) { const o = pawns[p]; await hop(K, o, spotOf(to, 0, 1), { dur: .55, h: 1.3 }); }
  return {
    root,
    async sync(G, me, { instant = false, res, a, p } = {}) {
      for (let q = 0; q < 4; q++) { if (q < G.n) { if (!pawns[q]) { pawns[q] = piece(SEAT[q], 'pawn', { scale: .75 }); root.add(pawns[q]); pawns[q].userData.prog = null; } } else if (pawns[q]) pawns[q].visible = false; }
      if (!instant && res && a?.t === 'roll' && p >= 0 && res.to !== undefined) {
        await walk(p, res.from, res.to);
        if (res.jump) { await K.wait(.5); await jump(p, res.jump.to); }
        if (res.jailed) { await K.wait(.35); await jump(p, JAIL); }
      } else if (!instant && res?.jailed && p >= 0) { await jump(p, JAIL); }
      state = G; placePawns(G); marks(G);
    },
    hilite(G, me, on) { pawns.forEach((o, q) => { if (o) o.userData.ring.visible = on && q === me; }); },
    async roll(v, ms, p, res) { await Promise.all([d1.roll(v, ms), d2.roll(res?.die2 || v, ms + 90)]); },
    show(v) { d1.show(state?.die || v); d2.show(state?.die2 || v); },
    update(dt, T) { K.update(dt); pulse(pawns, T); },
    clear() { pawns.forEach(o => { if (o) o.userData.ring.visible = false; }); },
    screen(i) { return toScreen(camera, center(i)); },
  };
}
