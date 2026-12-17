// NO ROAD BACK - shared utilities (RNG, math, spatial grid)
(function (root) {
  'use strict';
  const G = root.G || (root.G = {});

  // Serializable seeded RNG (mulberry32)
  class RNG {
    constructor(seed) { this.s = (seed >>> 0) || 1; }
    next() {
      this.s = (this.s + 0x6D2B79F5) | 0;
      let t = Math.imul(this.s ^ (this.s >>> 15), 1 | this.s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    range(a, b) { return a + (b - a) * this.next(); }
    int(a, b) { return a + Math.floor(this.next() * (b - a + 1)); }
    chance(p) { return this.next() < p; }
    pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }
    weighted(arr, wf) {
      let tot = 0;
      for (let i = 0; i < arr.length; i++) tot += Math.max(0, wf(arr[i], i));
      if (tot <= 0) return arr[0];
      let r = this.next() * tot;
      for (let i = 0; i < arr.length; i++) {
        r -= Math.max(0, wf(arr[i], i));
        if (r <= 0) return arr[i];
      }
      return arr[arr.length - 1];
    }
    shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(this.next() * (i + 1));
        const t = a[i]; a[i] = a[j]; a[j] = t;
      }
      return a;
    }
    sample(arr, n) { return this.shuffle(arr).slice(0, n); }
  }

  const util = {
    RNG,
    clamp(v, a, b) { return v < a ? a : v > b ? b : v; },
    lerp(a, b, t) { return a + (b - a) * t; },
    dist(ax, ay, bx, by) { const dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); },
    dist2(ax, ay, bx, by) { const dx = bx - ax, dy = by - ay; return dx * dx + dy * dy; },
    hash(n) { // integer hash -> [0,1)
      n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4);
      n = Math.imul(n, 0x27d4eb2d); n = n ^ (n >>> 15);
      return (n >>> 0) / 4294967296;
    },
    fmt(n) { return Math.round(n).toLocaleString('en-US'); },
    cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); },
  };

  // Uniform grid in a window that follows the squad. Out-of-window entries clamp to edge cells.
  class Grid {
    constructor(cs, cols, rows) {
      this.cs = cs; this.cols = cols; this.rows = rows;
      this.cells = new Array(cols * rows);
      for (let i = 0; i < this.cells.length; i++) this.cells[i] = [];
      this.used = [];
      this.ox = 0; this.oy = 0;
    }
    reset(ox, oy) {
      for (let i = 0; i < this.used.length; i++) this.cells[this.used[i]].length = 0;
      this.used.length = 0; this.ox = ox; this.oy = oy;
    }
    ci(x) { const c = Math.floor((x - this.ox) / this.cs); return c < 0 ? 0 : c >= this.cols ? this.cols - 1 : c; }
    ri(y) { const r = Math.floor((y - this.oy) / this.cs); return r < 0 ? 0 : r >= this.rows ? this.rows - 1 : r; }
    insert(u) {
      const i = this.ri(u.y) * this.cols + this.ci(u.x);
      const c = this.cells[i];
      if (c.length === 0) this.used.push(i);
      c.push(u);
    }
    // collects every entry whose cell overlaps the box around (x,y,r) into out
    query(x, y, r, out) {
      out.length = 0;
      const c0 = this.ci(x - r), c1 = this.ci(x + r), r0 = this.ri(y - r), r1 = this.ri(y + r);
      for (let rr = r0; rr <= r1; rr++) {
        const base = rr * this.cols;
        for (let cc = c0; cc <= c1; cc++) {
          const cell = this.cells[base + cc];
          for (let k = 0; k < cell.length; k++) out.push(cell[k]);
        }
      }
      return out;
    }
  }
  util.Grid = Grid;

  // the game was once called Evermarch: carry a save, the best march and the sound settings over to the new names
  try { if (typeof document !== 'undefined') for (const k of ['save', 'best', 'sound', 'audio']) { const v = localStorage.getItem('evermarch_' + k); if (v !== null) { if (localStorage.getItem('noroadback_' + k) === null) localStorage.setItem('noroadback_' + k, v); localStorage.removeItem('evermarch_' + k); } } } catch (e) { /* storage blocked */ }
  G.BODY = 2.25;  // every unit's size, as a multiple of the radius written in its data (applied once, when the data loads): half as big again since the 7-across grid

  G.util = util;
  G.rng = new RNG(12345);        // combat / moment-to-moment randomness
  G.rand = function () { return G.rng.next(); };
})(typeof window !== 'undefined' ? window : globalThis);
