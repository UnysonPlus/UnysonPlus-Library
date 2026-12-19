// Where things stand on the driveway: [x, z, turn in degrees]. The supplied models have a place of their own; anything else gets the freest one.
export const HOME = {
  desk: {mattress: [-3.75, -4.5, 2], bookshelf: [-.55, -4.45, -3], fridge: [-2.05, -4.2, -9], cabinet: [-5.95, -3.6, 12], washer: [-1.3, -3.4, 10], stove: [1.35, -4.1, -12], armchair: [-5.35, -1.5, 32], sofa: [-3.1, -2.3, 5], tv: [-.75, -1.9, 14], boxes: [.45, -2.5, 4], tyres: [-4.5, -.1, 0], bags: [-1.35, -.35, 0], chair: [-2.75, .1, -28]},
  phone: {mattress: [-1.75, -4.5, 2], bookshelf: [1.95, -4.4, -3], fridge: [.3, -4.2, -9], cabinet: [-2.6, -3, 12], washer: [1, -3.1, 10], stove: [2.75, -2.7, -12], armchair: [-2.55, -.5, 32], sofa: [-.85, -1.6, 5], tv: [1.15, -1.1, 14], boxes: [2.3, -.9, 4], tyres: [-1.5, .75, 0], bags: [1.9, 1, 0], chair: [.15, .5, -28]}
};
const AREA = {desk: [-6.3, 1.9, -4.35, .3], phone: [-2.7, 2.8, -4.35, 1]};
export function places(things, size) { // size: key -> {x, z} half widths and h the height
  const out = {};
  for (const L of ['desk', 'phone']) {
    const at = out[L] = {}, used = new Set, rest = [];
    for (const t of things) { const own = t[L]; if (own) at[t.k] = own; else if (HOME[L][t.model] && !used.has(t.model)) { used.add(t.model); at[t.k] = HOME[L][t.model] } else rest.push(t) }
    rest.sort((a, b) => size[b.k].x * size[b.k].z - size[a.k].x * size[a.k].z);
    const R = k => Math.hypot(size[k].x, size[k].z) * .8, [x0, x1, z0, z1] = AREA[L];
    rest.forEach((t, n) => {
      let best = null, bs = -1e9; const r = R(t.k);
      for (let x = x0; x <= x1; x += .2) for (let z = z0; z <= z1; z += .2) {
        let free = 9; for (const k in at) free = Math.min(free, Math.hypot(at[k][0] - x, at[k][1] - z) - r - R(k));
        const back = (z - z0) / (z1 - z0), s = Math.min(free, .35) * 4 - (size[t.k].h > 1.1 ? back : 1 - back) * .6 - Math.abs(x - (x0 + x1) / 2) * .04; if (s > bs) { bs = s; best = [x, z] }
      }
      at[t.k] = [best[0], best[1], (n * 47 % 31) - 15];
    });
  }
  return out;
}
