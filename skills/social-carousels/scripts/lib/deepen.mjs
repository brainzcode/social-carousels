// The pixel work behind deepen.mjs, in one self-contained factory so it runs in Node (tests) and in the browser page.
export function deepenFactory() {
  const hsv = (r, g, b) => {
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    let h = 0;
    if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [(h * 60 + 360) % 360, max ? d / max : 0, max / 255];
  };
  const hueGap = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
  const median = a => { a.sort((p, q) => p - q); const m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
  // data: RGBA bytes of a W x H image. Returns the backdrop color before and after, the share deepened, and new bytes.
  function deepen(data, W, H, factor, tol) {
    const band = [[], [], []];
    for (let y = Math.floor(H * 0.04); y < Math.floor(H * 0.12); y++) for (let x = Math.floor(W * 0.1); x < Math.floor(W * 0.9); x++) {
      const i = (y * W + x) * 4; band[0].push(data[i]); band[1].push(data[i + 1]); band[2].push(data[i + 2]);
    }
    const bg = band.map(median), [bh, bs] = hsv(...bg);
    let mask = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) {
      const [h, s, v] = hsv(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
      // Same hue as the backdrop, clearly colored (not grey or white), and not near-black: backdrop, shading or shadow.
      const hueOk = Math.max(0, Math.min(1, (tol - hueGap(h, bh)) / (tol * 0.35)));
      // Only clearly colored pixels count: a white subject's warm reflection of the backdrop stays as it was.
      const satOk = Math.max(0, Math.min(1, (s - bs * 0.5) / (bs * 0.2 + 1e-6)));
      mask[i] = bs < 0.15 ? 0 : hueOk * satOk * (v > 0.08 ? 1 : 0);
    }
    const k = []; let sum = 0; for (let i = -9; i <= 9; i++) { k.push(Math.exp(-0.5 * (i / 3) ** 2)); sum += k[k.length - 1]; }
    const blur = (m, horiz) => { const o = new Float32Array(W * H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let a = 0;
        for (let j = -9; j <= 9; j++) { const xx = horiz ? Math.min(W - 1, Math.max(0, x + j)) : x, yy = horiz ? y : Math.min(H - 1, Math.max(0, y + j)); a += m[yy * W + xx] * k[j + 9]; }
        o[y * W + x] = a / sum; }
      return o; };
    // Feather, but never below the raw mask: backdrop pixels next to the subject stay fully deepened (no light rim), and
    // the soft step falls on the subject's own anti-aliased edge.
    const soft = blur(blur(mask, true), false);
    for (let i = 0; i < W * H; i++) soft[i] = Math.max(soft[i], mask[i]);
    mask = soft;
    const out = new Uint8ClampedArray(data.length);
    let share = 0;
    for (let i = 0; i < W * H; i++) {
      const m = 1 - mask[i] * (1 - factor); share += mask[i];
      out[i * 4] = data[i * 4] * m; out[i * 4 + 1] = data[i * 4 + 1] * m; out[i * 4 + 2] = data[i * 4 + 2] * m; out[i * 4 + 3] = 255;
    }
    const nb = [[], [], []];
    for (let y = Math.floor(H * 0.04); y < Math.floor(H * 0.12); y++) for (let x = Math.floor(W * 0.1); x < Math.floor(W * 0.9); x++) {
      const i = (y * W + x) * 4; nb[0].push(out[i]); nb[1].push(out[i + 1]); nb[2].push(out[i + 2]);
    }
    const hex = v => '#' + v.map(n => Math.round(n).toString(16).padStart(2, '0')).join('').toUpperCase();
    return { before: hex(bg), after: hex(nb.map(median)), share: share / (W * H), out };
  }
  return { deepen, hsv };
}

export const { deepen, hsv } = deepenFactory();
