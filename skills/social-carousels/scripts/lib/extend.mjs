// Backdrop extension for new platform shapes. A slide is never cropped or stretched: it is placed whole and its own
// backdrop is continued to fill the rest. The extension takes the colour of the slide's outer edge, smoothed so an
// object touching the edge doesn't smear, easing to the edge's average colour further out.
//
// Where a figure is cut by the edge, its pixels are swapped for the backdrop before smoothing. The backdrop along an
// edge is read from the outermost corners, then refined along the edge, so a floor lit in the middle carries on lit.
// An edge that is nearly all figure (art running off the slide) continues the opposite edge's backdrop instead, so the
// slide sits on one ground, like a panel on a page.
//
// Everything is inside one factory with no outside references, so the same source runs in Node (tests) and in the
// browser page that does the pixel work (platforms.mjs injects `extendFactory.toString()`).

export function extendFactory() {
  const FAR = 30;            // summed RGB distance beyond which an edge pixel is foreground, not backdrop
  const MOSTLY_FIGURE = 0.25; // below this share of backdrop pixels, an edge takes the opposite edge's ground

  // An image here is { w, h, d: Float32Array(w * h * 3) } (RGB, row-major).
  const at = (img, x, y) => (y * img.w + x) * 3;

  function gaussKernel(sigma) {
    const r = Math.ceil(3 * sigma), k = new Float32Array(2 * r + 1);
    let s = 0;
    for (let i = -r; i <= r; i++) { k[i + r] = Math.exp(-0.5 * (i / sigma) ** 2); s += k[i + r]; }
    for (let i = 0; i < k.length; i++) k[i] /= s;
    return { k, r };
  }

  // Gaussian smoothing of a line (n x 3) along its length. `pad`: 'reflect' (mirror, edge not repeated) or 'clamp'.
  function smooth(line, n, sigma, pad) {
    const { k, r } = gaussKernel(sigma), out = new Float32Array(n * 3);
    const idx = i => {
      if (i >= 0 && i < n) return i;
      if (pad === 'clamp') return i < 0 ? 0 : n - 1;
      let j = i;
      while (j < 0 || j >= n) j = j < 0 ? -j : 2 * (n - 1) - j;
      return j;
    };
    for (let i = 0; i < n; i++) {
      let a = 0, b = 0, c = 0;
      for (let t = -r; t <= r; t++) {
        const j = idx(i + t) * 3, w = k[t + r];
        a += line[j] * w; b += line[j + 1] * w; c += line[j + 2] * w;
      }
      out[i * 3] = a; out[i * 3 + 1] = b; out[i * 3 + 2] = c;
    }
    return out;
  }

  function median(vals) {
    const s = Float32Array.from(vals).sort(), m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }

  const dist = (a, i, b, j) => Math.abs(a[i] - b[j]) + Math.abs(a[i + 1] - b[j + 1]) + Math.abs(a[i + 2] - b[j + 2]);

  // The backdrop colour at each point of an edge line (n x 3), and which pixels are backdrop.
  function backdrop(edge, n) {
    const k = Math.max(8, Math.floor(n / 40));
    const ends = [0, 1].map(side => [0, 1, 2].map(c => {
      const v = [];
      for (let i = 0; i < k; i++) v.push(edge[(side ? n - k + i : i) * 3 + c]);
      return median(v);
    }));
    let est = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const t = n > 1 ? i / (n - 1) : 0;
      for (let c = 0; c < 3; c++) est[i * 3 + c] = ends[0][c] * (1 - t) + ends[1][c] * t;
    }
    const inliers = () => {
      const m = new Uint8Array(n);
      for (let i = 0; i < n; i++) m[i] = dist(edge, i * 3, est, i * 3) <= FAR ? 1 : 0;
      return m;
    };
    for (let round = 0; round < 6; round++) {
      const m = inliers(), keep = [];
      for (let i = 0; i < n; i++) if (m[i]) keep.push(i);
      if (keep.length < 2) break;
      // Interpolate inlier values across the gaps (flat beyond the first and last inlier), then smooth.
      const bridged = new Float32Array(n * 3);
      let p = 0;
      for (let i = 0; i < n; i++) {
        while (p < keep.length - 1 && keep[p + 1] <= i) p++;
        const a = keep[p], b = keep[Math.min(p + 1, keep.length - 1)];
        const t = i <= a ? 0 : i >= b ? 1 : (i - a) / (b - a);
        const ia = i < keep[0] ? keep[0] : a, ib = i < keep[0] ? keep[0] : b;
        for (let c = 0; c < 3; c++) bridged[i * 3 + c] = edge[ia * 3 + c] * (1 - t) + edge[ib * 3 + c] * t;
      }
      est = smooth(bridged, n, 30, 'reflect');
    }
    return { est, inl: inliers() };
  }

  // Rows 2..13 (or the last 12 but two) of an image, averaged: the edge line.
  function edgeLine(img, bottom) {
    const { w, h, d } = img, line = new Float32Array(w * 3);
    const y0 = bottom ? h - 14 : 2;
    for (let y = y0; y < y0 + 12; y++) for (let x = 0; x < w; x++) {
      const i = at(img, x, y);
      line[x * 3] += d[i] / 12; line[x * 3 + 1] += d[i + 1] / 12; line[x * 3 + 2] += d[i + 2] / 12;
    }
    return line;
  }

  // Add `top` rows above and `bottom` rows below.
  function extendVertical(img, top, bottom) {
    const { w, h } = img;
    const edges = { top: edgeLine(img, false), bottom: edgeLine(img, true) };
    const found = { top: backdrop(edges.top, w), bottom: backdrop(edges.bottom, w) };
    const run = (side, length) => {
      const edge = edges[side], { est, inl } = found[side];
      let share = 0;
      for (let i = 0; i < w; i++) share += inl[i];
      share /= w;
      let clean = new Float32Array(w * 3);
      if (share < MOSTLY_FIGURE) {
        const other = found[side === 'top' ? 'bottom' : 'top'].est, mean = [0, 0, 0];
        for (let i = 0; i < w; i++) for (let c = 0; c < 3; c++) mean[c] += other[i * 3 + c] / w;
        for (let i = 0; i < w; i++) for (let c = 0; c < 3; c++) clean[i * 3 + c] = mean[c];
      } else {
        for (let i = 0; i < w; i++) for (let c = 0; c < 3; c++) clean[i * 3 + c] = inl[i] ? edge[i * 3 + c] : est[i * 3 + c];
      }
      for (let i = 0; i < clean.length; i++) clean[i] = Math.trunc(Math.min(255, Math.max(0, clean[i])));
      const near = smooth(clean, w, 40, 'clamp'), far = [0, 0, 0];
      for (let i = 0; i < w; i++) for (let c = 0; c < 3; c++) far[c] += clean[i * 3 + c] / w;
      const rows = new Float32Array(length * w * 3);
      for (let r = 0; r < length; r++) {
        const t = length > 1 ? (r / (length - 1)) ** 1.5 : 0;
        for (let i = 0; i < w; i++) for (let c = 0; c < 3; c++) rows[(r * w + i) * 3 + c] = near[i * 3 + c] * (1 - t) + far[c] * t;
      }
      return rows;
    };
    const out = { w, h: h + top + bottom, d: new Float32Array(w * (h + top + bottom) * 3) };
    const tRun = run('top', top), bRun = run('bottom', bottom);
    for (let r = 0; r < top; r++) out.d.set(tRun.subarray((top - 1 - r) * w * 3, (top - r) * w * 3), r * w * 3);
    out.d.set(img.d, top * w * 3);
    out.d.set(bRun, (top + h) * w * 3);
    return out;
  }

  function transpose(img) {
    const { w, h, d } = img, o = new Float32Array(d.length);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 3, j = (x * h + y) * 3;
      o[j] = d[i]; o[j + 1] = d[i + 1]; o[j + 2] = d[i + 2];
    }
    return { w: h, h: w, d: o };
  }

  // Add `left` columns on the left and `right` on the right.
  const extendHorizontal = (img, left, right) => transpose(extendVertical(transpose(img), left, right));

  // Share of backdrop pixels on each edge (for reports and tests).
  function edgeShares(img) {
    const share = line => { const { inl } = backdrop(line, img.w); let s = 0; for (const v of inl) s += v; return s / img.w; };
    return { top: share(edgeLine(img, false)), bottom: share(edgeLine(img, true)) };
  }

  // RGBA bytes (canvas ImageData) <-> the RGB float image used here.
  function fromRGBA(data, w, h) {
    const d = new Float32Array(w * h * 3);
    for (let i = 0, j = 0; i < w * h; i++, j += 4) { d[i * 3] = data[j]; d[i * 3 + 1] = data[j + 1]; d[i * 3 + 2] = data[j + 2]; }
    return { w, h, d };
  }
  function toRGBA(img) {
    const out = new Uint8ClampedArray(img.w * img.h * 4);
    for (let i = 0, j = 0; i < img.w * img.h; i++, j += 4) {
      out[j] = Math.round(img.d[i * 3]); out[j + 1] = Math.round(img.d[i * 3 + 1]); out[j + 2] = Math.round(img.d[i * 3 + 2]); out[j + 3] = 255;
    }
    return out;
  }

  return { FAR, MOSTLY_FIGURE, backdrop, extendVertical, extendHorizontal, edgeShares, fromRGBA, toRGBA };
}

export const { extendVertical, extendHorizontal, edgeShares, fromRGBA, toRGBA, backdrop } = extendFactory();
