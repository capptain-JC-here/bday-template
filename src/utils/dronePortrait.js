/**
 * Drone Show portrait processor & single-stroke font generator.
 * Implements the tuned pipeline for any photo (any background, skin tone, exposure).
 */

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const smoothstep = (x) => {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
};
export const smootherstep = (x) => {
  const t = clamp(x, 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
};

function percentile(values, p) {
  if (!values.length) return 0;
  const arr = Float32Array.from(values);
  arr.sort();
  const idx = clamp(Math.floor(p * (arr.length - 1)), 0, arr.length - 1);
  return arr[idx];
}

function rgbDist(r1, g1, b1, r2, g2, b2) {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function luminance(r, g, b) {
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function rgbToHsv(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  const sat = max === 0 ? 0 : d / max;
  let hue = 0;
  if (d > 0) {
    if (max === rn) hue = ((gn - bn) / d) % 6;
    else if (max === gn) hue = (bn - rn) / d + 2;
    else hue = (rn - gn) / d + 4;
    hue *= 60;
    if (hue < 0) hue += 360;
  }
  return { hue, sat };
}

function inOval(x, y, cx, cy, rx, ry) {
  if (rx <= 0 || ry <= 0) return false;
  const dx = (x - cx) / rx;
  const dy = (y - cy) / ry;
  return dx * dx + dy * dy <= 1;
}

// K-means (k=4, 10 iterations) on background samples; drops clusters < 10%
function learnBackgroundClusters(samples) {
  if (!samples.length) return [[128, 128, 128]];
  const k = Math.min(4, samples.length);
  const centers = [];
  for (let i = 0; i < k; i += 1) {
    const idx = Math.floor((i * (samples.length - 1)) / Math.max(1, k - 1));
    centers.push([...samples[idx]]);
  }
  const counts = new Int32Array(k);
  const sums = Array.from({ length: k }, () => [0, 0, 0]);

  for (let iter = 0; iter < 10; iter += 1) {
    counts.fill(0);
    for (let c = 0; c < k; c += 1) {
      sums[c][0] = 0;
      sums[c][1] = 0;
      sums[c][2] = 0;
    }
    for (let i = 0; i < samples.length; i += 1) {
      const s = samples[i];
      let best = 0;
      let bestD = Infinity;
      for (let c = 0; c < k; c += 1) {
        const d = rgbDist(s[0], s[1], s[2], centers[c][0], centers[c][1], centers[c][2]);
        if (d < bestD) {
          bestD = d;
          best = c;
        }
      }
      counts[best] += 1;
      sums[best][0] += s[0];
      sums[best][1] += s[1];
      sums[best][2] += s[2];
    }
    for (let c = 0; c < k; c += 1) {
      if (counts[c] > 0) {
        centers[c][0] = sums[c][0] / counts[c];
        centers[c][1] = sums[c][1] / counts[c];
        centers[c][2] = sums[c][2] / counts[c];
      }
    }
  }

  const kept = [];
  const minCount = samples.length * 0.1;
  for (let c = 0; c < k; c += 1) {
    if (counts[c] >= minCount) kept.push(centers[c]);
  }
  return kept.length ? kept : [centers[0]];
}

// Connected component extraction returning largest component mask
function keepLargestComponent(mask, w, h) {
  const n = w * h;
  const labels = new Int32Array(n);
  const stack = [];
  let bestLabel = 0;
  let bestArea = 0;
  let label = 0;

  for (let i = 0; i < n; i += 1) {
    if (!mask[i] || labels[i]) continue;
    label += 1;
    let area = 0;
    stack.push(i);
    labels[i] = label;
    while (stack.length) {
      const p = stack.pop();
      area += 1;
      const x = p % w;
      const y = (p - x) / w;
      if (x > 0 && mask[p - 1] && !labels[p - 1]) { labels[p - 1] = label; stack.push(p - 1); }
      if (x < w - 1 && mask[p + 1] && !labels[p + 1]) { labels[p + 1] = label; stack.push(p + 1); }
      if (y > 0 && mask[p - w] && !labels[p - w]) { labels[p - w] = label; stack.push(p - w); }
      if (y < h - 1 && mask[p + w] && !labels[p + w]) { labels[p + w] = label; stack.push(p + w); }
    }
    if (area > bestArea) {
      bestArea = area;
      bestLabel = label;
    }
  }

  const out = new Uint8Array(n);
  for (let i = 0; i < n; i += 1) {
    if (labels[i] === bestLabel) out[i] = 1;
  }
  return { mask: out, area: bestArea };
}

function removeBackground(data, w, h, protectOval) {
  const n = w * h;
  const samples = [];
  const topRows = Math.min(3, h);
  for (let y = 0; y < topRows; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const o = (y * w + x) * 4;
      if (data[o + 3] >= 128) samples.push([data[o], data[o + 1], data[o + 2]]);
    }
  }
  const sideH = Math.floor(h * 0.62);
  const sideCols = Math.min(3, w);
  for (let y = 0; y < sideH; y += 1) {
    for (let c = 0; c < sideCols; c += 1) {
      const oL = (y * w + c) * 4;
      if (data[oL + 3] >= 128) samples.push([data[oL], data[oL + 1], data[oL + 2]]);
      const oR = (y * w + (w - 1 - c)) * 4;
      if (data[oR + 3] >= 128) samples.push([data[oR], data[oR + 1], data[oR + 2]]);
    }
  }

  const clusters = learnBackgroundClusters(samples);
  const sampleDists = samples.map((s) => {
    let best = Infinity;
    for (let c = 0; c < clusters.length; c += 1) {
      const d = rgbDist(s[0], s[1], s[2], clusters[c][0], clusters[c][1], clusters[c][2]);
      if (d < best) best = d;
    }
    return best;
  });
  const spread = percentile(sampleDists, 0.85);
  const tol = clamp(spread * 1.6 + 16, 24, 72);

  const bgDist = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    const o = i * 4;
    if (data[o + 3] < 128) {
      bgDist[i] = 0;
      continue;
    }
    let best = Infinity;
    for (let c = 0; c < clusters.length; c += 1) {
      const d = rgbDist(data[o], data[o + 1], data[o + 2], clusters[c][0], clusters[c][1], clusters[c][2]);
      if (d < best) best = d;
    }
    bgDist[i] = best;
  }

  const isBg = new Uint8Array(n);
  const queue = [];
  const tryEnqueue = (x, y) => {
    const i = y * w + x;
    if (isBg[i]) return;
    if (data[i * 4 + 3] >= 128 && inOval(x, y, protectOval.cx, protectOval.cy, protectOval.rx, protectOval.ry)) return;
    if (data[i * 4 + 3] < 128 || bgDist[i] < tol) {
      isBg[i] = 1;
      queue.push(i);
    }
  };

  for (let x = 0; x < w; x += 1) {
    tryEnqueue(x, 0);
    tryEnqueue(x, h - 1);
  }
  for (let y = 0; y < h; y += 1) {
    tryEnqueue(0, y);
    tryEnqueue(w - 1, y);
  }

  let head = 0;
  while (head < queue.length) {
    const p = queue[head++];
    const x = p % w;
    const y = (p - x) / w;
    if (x > 0) tryEnqueue(x - 1, y);
    if (x < w - 1) tryEnqueue(x + 1, y);
    if (y > 0) tryEnqueue(x, y - 1);
    if (y < h - 1) tryEnqueue(x, y + 1);
  }

  const fg = new Uint8Array(n);
  for (let i = 0; i < n; i += 1) {
    if (!isBg[i] && data[i * 4 + 3] >= 128) fg[i] = 1;
  }
  const { mask, area } = keepLargestComponent(fg, w, h);
  const ratio = area / n;
  const fallback = ratio < 0.05 || ratio > 0.92;
  return { mask, fallback };
}

function findFace(data, mask, w, h) {
  const n = w * h;
  let chromaSum = 0;
  let chromaCount = 0;
  for (let i = 0; i < n; i += 1) {
    if (!mask[i]) continue;
    const o = i * 4;
    chromaSum += Math.max(data[o], data[o + 1], data[o + 2]) - Math.min(data[o], data[o + 1], data[o + 2]);
    chromaCount += 1;
  }
  const isGrayscale = chromaCount > 0 && chromaSum / chromaCount < 16;

  const candidate = new Uint8Array(n);
  if (isGrayscale) {
    const lumas = [];
    const maxY = Math.floor(h * 0.7);
    for (let y = 0; y < maxY; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const i = y * w + x;
        if (!mask[i]) continue;
        const o = i * 4;
        lumas.push(luminance(data[o], data[o + 1], data[o + 2]));
      }
    }
    const thresh = percentile(lumas, 0.62);
    for (let y = 0; y < maxY; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const i = y * w + x;
        if (!mask[i]) continue;
        const o = i * 4;
        if (luminance(data[o], data[o + 1], data[o + 2]) > thresh) candidate[i] = 1;
      }
    }
  } else {
    const skinLumas = [];
    const skinMask = new Uint8Array(n);
    for (let i = 0; i < n; i += 1) {
      if (!mask[i]) continue;
      const o = i * 4;
      const r = data[o];
      const g = data[o + 1];
      const b = data[o + 2];
      const Y = 0.299 * r + 0.587 * g + 0.114 * b;
      const Cb = 128 - 0.1687 * r - 0.3313 * g + 0.5 * b;
      const Cr = 128 + 0.5 * r - 0.4187 * g - 0.0813 * b;
      if (Y > 30 && Cr > 136 && Cr < 178 && Cb > 80 && Cb < 132 && r > b) {
        skinMask[i] = 1;
        skinLumas.push(Y);
      }
    }
    const minY = percentile(skinLumas, 0.9) * 0.55;
    for (let i = 0; i < n; i += 1) {
      if (!skinMask[i]) continue;
      const o = i * 4;
      const Y = 0.299 * data[o] + 0.587 * data[o + 1] + 0.114 * data[o + 2];
      if (Y > minY) candidate[i] = 1;
    }
  }

  let subjTop = h;
  let subjBot = 0;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      if (mask[y * w + x]) {
        if (y < subjTop) subjTop = y;
        if (y > subjBot) subjBot = y;
      }
    }
  }
  const subjH = Math.max(1, subjBot - subjTop);

  const visited = new Uint8Array(n);
  const minSize = Math.max(30, n * 0.0004);
  let bestScore = -1;
  let bestBlob = null;

  for (let i = 0; i < n; i += 1) {
    if (!candidate[i] || visited[i]) continue;
    const stack = [i];
    const pixels = [];
    visited[i] = 1;
    let minX = w; let maxX = 0; let minY = h; let maxY = 0;
    let touchesEdge = false;
    while (stack.length) {
      const p = stack.pop();
      pixels.push(p);
      const x = p % w;
      const y = (p - x) / w;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (x === 0 || x === w - 1 || y === 0 || y === h - 1) touchesEdge = true;
      if (x > 0 && candidate[p - 1] && !visited[p - 1]) { visited[p - 1] = 1; stack.push(p - 1); }
      if (x < w - 1 && candidate[p + 1] && !visited[p + 1]) { visited[p + 1] = 1; stack.push(p + 1); }
      if (y > 0 && candidate[p - w] && !visited[p - w]) { visited[p - w] = 1; stack.push(p - w); }
      if (y < h - 1 && candidate[p + w] && !visited[p + w]) { visited[p + w] = 1; stack.push(p + w); }
    }
    if (pixels.length < minSize) continue;

    const bw = Math.max(1, maxX - minX + 1);
    const bh = Math.max(1, maxY - minY + 1);
    const aspect = bh / bw;
    const fill = pixels.length / (bw * bh);
    let shape = aspect >= 0.7 && aspect <= 3 ? 1 : 0.35;
    shape *= fill > 0.4 ? 1 : fill > 0.25 ? 0.6 : 0.3;

    const cx = (minX + maxX) / 2;
    const centrality = 1 - clamp(Math.abs(cx - w / 2) / (w * 0.65), 0, 0.7);
    const topness = 1 - clamp((minY - subjTop) / subjH, 0, 0.85);

    let score = Math.sqrt(pixels.length) * shape * centrality * (0.4 + 0.6 * topness);
    if (touchesEdge) score *= 0.12;
    if (pixels.length > n * 0.25) score *= 0.1;

    if (score > bestScore) {
      bestScore = score;
      bestBlob = { pixels, minX, maxX, minY, maxY };
    }
  }

  if (!bestBlob) {
    const fw = w * 0.4;
    const fh = fw * 1.32;
    const fx = w * 0.5;
    const fy = h * 0.38;
    return { x: fx - fw / 2, y: fy - fh / 2, w: fw, h: fh, cx: fx, cy: fy, rx: (fw / 2) * 1.06, ry: (fh / 2) * 1.06 };
  }

  const blobH = bestBlob.maxY - bestBlob.minY + 1;
  const topLimit = bestBlob.minY + blobH * 0.45;
  const rowWidths = [];
  const rowCenters = [];
  const rowMap = new Map();
  for (let i = 0; i < bestBlob.pixels.length; i += 1) {
    const p = bestBlob.pixels[i];
    const x = p % w;
    const y = (p - x) / w;
    if (y > topLimit) continue;
    const entry = rowMap.get(y);
    if (!entry) rowMap.set(y, [x, x]);
    else {
      if (x < entry[0]) entry[0] = x;
      if (x > entry[1]) entry[1] = x;
    }
  }
  rowMap.forEach(([lx, rx]) => {
    rowWidths.push(rx - lx + 1);
    rowCenters.push((lx + rx) / 2);
  });

  const fw = Math.max(24, percentile(rowWidths, 0.7));
  const fh = fw * 1.32;
  const cx = rowCenters.length ? percentile(rowCenters, 0.5) : (bestBlob.minX + bestBlob.maxX) / 2;
  const fy = Math.max(0, bestBlob.minY - fw * 0.08);
  return {
    x: cx - fw / 2,
    y: fy,
    w: fw,
    h: fh,
    cx,
    cy: fy + fh / 2,
    rx: (fw / 2) * 1.06,
    ry: (fh / 2) * 1.06,
  };
}

function drawResized(img, crop, targetW = 360) {
  const srcX = crop ? crop.x : 0;
  const srcY = crop ? crop.y : 0;
  const srcW = crop ? crop.w : img.naturalWidth || img.width;
  const srcH = crop ? crop.h : img.naturalHeight || img.height;

  const scale = targetW / srcW;
  const w = Math.round(targetW);
  const h = Math.max(120, Math.round(srcH * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, w, h);
  return { canvas, ctx, w, h, imageData: ctx.getImageData(0, 0, w, h) };
}

function analyzePhoto(img, crop = null) {
  const { w, h, imageData } = drawResized(img, crop, 360);
  const data = imageData.data;

  // Pass 1 background removal + face finding
  const pass1Oval = { cx: w * 0.5, cy: h * 0.42, rx: w * 0.13, ry: h * 0.18 };
  let bg = removeBackground(data, w, h, pass1Oval);
  let baseMask = bg.fallback ? new Uint8Array(w * h).fill(1) : bg.mask;
  const face = findFace(data, baseMask, w, h);

  // Pass 2 background removal protecting 1.2x face oval
  const pass2Oval = { cx: face.cx, cy: face.cy, rx: face.rx * 1.2, ry: face.ry * 1.2 };
  bg = removeBackground(data, w, h, pass2Oval);
  let mask = bg.mask;
  if (bg.fallback) {
    mask = new Uint8Array(w * h);
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const headHit = inOval(x, y, face.cx, face.cy * 0.96, face.rx * 1.38, face.ry * 1.38);
        const shoulderHit = inOval(x, y, face.cx, face.y + face.h * 1.95, face.w * 1.55, face.h * 1.25);
        if (headHit || shoulderHit) mask[y * w + x] = 1;
      }
    }
  }

  return { w, h, data, mask, face, crop };
}

// Single-stroke vector drone font (4x6 grid, y down)
const O_ = [[1, 0], [3, 0], [4, 1], [4, 5], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0]];
const P_ = [[0, 6], [0, 0], [3, 0], [4, 1], [4, 2], [3, 3], [0, 3]];

const FONT_GLYPHS = {
  A: [[[0, 6], [2, 0], [4, 6]], [[0.7, 4], [3.3, 4]]],
  B: [P_, [[3, 3], [4, 4], [4, 5], [3, 6], [0, 6]]],
  C: [[[4, 1], [3, 0], [1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5]]],
  D: [[[0, 0], [0, 6], [2.5, 6], [4, 4.5], [4, 1.5], [2.5, 0], [0, 0]]],
  E: [[[4, 0], [0, 0], [0, 6], [4, 6]], [[0, 3], [3, 3]]],
  F: [[[4, 0], [0, 0], [0, 6]], [[0, 3], [3, 3]]],
  G: [[[4, 1], [3, 0], [1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5], [4, 3.5], [2.5, 3.5]]],
  H: [[[0, 0], [0, 6]], [[4, 0], [4, 6]], [[0, 3], [4, 3]]],
  I: [[[1, 0], [3, 0]], [[2, 0], [2, 6]], [[1, 6], [3, 6]]],
  J: [[[4, 0], [4, 5], [3, 6], [1, 6], [0, 5]]],
  K: [[[0, 0], [0, 6]], [[4, 0], [0, 3.5]], [[1.3, 2.6], [4, 6]]],
  L: [[[0, 0], [0, 6], [4, 6]]],
  M: [[[0, 6], [0, 0], [2, 3], [4, 0], [4, 6]]],
  N: [[[0, 6], [0, 0], [4, 6], [4, 0]]],
  O: [O_],
  P: [P_],
  Q: [O_, [[2.5, 4.5], [4, 6]]],
  R: [P_, [[2, 3], [4, 6]]],
  S: [[[4, 1], [3, 0], [1, 0], [0, 1], [0, 2], [1, 3], [3, 3], [4, 4], [4, 5], [3, 6], [1, 6], [0, 5]]],
  T: [[[0, 0], [4, 0]], [[2, 0], [2, 6]]],
  U: [[[0, 0], [0, 5], [1, 6], [3, 6], [4, 5], [4, 0]]],
  V: [[[0, 0], [2, 6], [4, 0]]],
  W: [[[0, 0], [1, 6], [2, 3], [3, 6], [4, 0]]],
  X: [[[0, 0], [4, 6]], [[4, 0], [0, 6]]],
  Y: [[[0, 0], [2, 3], [4, 0]], [[2, 3], [2, 6]]],
  Z: [[[0, 0], [4, 0], [0, 6], [4, 6]]],
  0: [O_],
  1: [[[1, 1], [2, 0], [2, 6]], [[1, 6], [3, 6]]],
  2: [[[0, 1], [1, 0], [3, 0], [4, 1], [4, 2], [0, 6], [4, 6]]],
  3: [[[0, 1], [1, 0], [3, 0], [4, 1], [4, 2], [3, 3], [1.5, 3]], [[3, 3], [4, 4], [4, 5], [3, 6], [1, 6], [0, 5]]],
  4: [[[3, 6], [3, 0], [0, 4], [4, 4]]],
  5: [[[4, 0], [0, 0], [0, 3], [3, 3], [4, 4], [4, 5], [3, 6], [0, 6]]],
  6: [[[4, 0.5], [3, 0], [1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5], [4, 4], [3, 3], [0, 3]]],
  7: [[[0, 0], [4, 0], [1.5, 6]]],
  8: [[[1, 3], [0, 2], [0, 1], [1, 0], [3, 0], [4, 1], [4, 2], [3, 3], [1, 3], [0, 4], [0, 5], [1, 6], [3, 6], [4, 5], [4, 4], [3, 3]]],
  9: [[[4, 3], [1, 3], [0, 2], [0, 1], [1, 0], [3, 0], [4, 1], [4, 5], [3, 6], [1, 6]]],
  '-': [[[1, 3], [3, 3]]],
  '!': [[[2, 0], [2, 4.2]], [[2, 6], [2, 6]]],
  '.': [[[2, 6], [2, 6]]],
  '♥': [[[2, 6], [0, 3], [0, 1], [1, 0], [2, 1], [3, 0], [4, 1], [4, 3], [2, 6]]],
};

function buildNameDrones(rawName, centerX, topY, maxWidth, textH) {
  const name = (rawName || '').toUpperCase().trim().slice(0, 24);
  if (!name || textH <= 0) return [];

  const charW = 4;
  const charGap = 1.6;
  const totalUnits = name.length * charW + Math.max(0, name.length - 1) * charGap;
  let unit = textH / 6;
  if (totalUnits * unit > maxWidth) {
    unit = maxWidth / totalUnits;
  }
  const step = 0.78 * unit;
  const minDup = step * 0.7;
  const minDupSq = minDup * minDup;

  const startX = centerX - (totalUnits * unit) / 2;
  const pts = [];

  for (let ci = 0; ci < name.length; ci += 1) {
    const ch = name[ci];
    const glyph = FONT_GLYPHS[ch];
    const ox = startX + ci * (charW + charGap) * unit;
    if (!glyph) continue;

    for (let s = 0; s < glyph.length; s += 1) {
      const poly = glyph[s];
      for (let p = 0; p < poly.length; p += 1) {
        if (poly.length === 1 || p === poly.length - 1) {
          if (poly.length === 1 || (poly.length === 2 && poly[0][0] === poly[1][0] && poly[0][1] === poly[1][1])) {
            pts.push([ox + poly[p][0] * unit, topY + poly[p][1] * unit]);
          }
          continue;
        }
        const [x0, y0] = poly[p];
        const [x1, y1] = poly[p + 1];
        const sx = (x1 - x0) * unit;
        const sy = (y1 - y0) * unit;
        const segLen = Math.hypot(sx, sy);
        const steps = Math.max(1, Math.round(segLen / step));
        for (let k = 0; k <= steps; k += 1) {
          const f = k / steps;
          pts.push([ox + (x0 + (x1 - x0) * f) * unit, topY + (y0 + (y1 - y0) * f) * unit]);
        }
      }
    }
  }

  // Deduplicate closer than 0.7 steps
  const kept = [];
  for (let i = 0; i < pts.length; i += 1) {
    const [x, y] = pts[i];
    let ok = true;
    for (let j = 0; j < kept.length; j += 1) {
      const dx = x - kept[j][0];
      const dy = y - kept[j][1];
      if (dx * dx + dy * dy < minDupSq) {
        ok = false;
        break;
      }
    }
    if (ok) kept.push([x, y]);
  }
  return kept;
}

class SpatialHash {
  constructor(cellSize) {
    this.cell = Math.max(2, cellSize);
    this.map = new Map();
  }

  key(cx, cy) {
    return (cx + 10000) * 20000 + (cy + 10000);
  }

  add(x, y) {
    const cx = Math.floor(x / this.cell);
    const cy = Math.floor(y / this.cell);
    const k = this.key(cx, cy);
    const bucket = this.map.get(k);
    if (bucket) bucket.push([x, y]);
    else this.map.set(k, [[x, y]]);
  }

  hasCloserThan(x, y, dist) {
    const dSq = dist * dist;
    const r = Math.ceil(dist / this.cell);
    const cx = Math.floor(x / this.cell);
    const cy = Math.floor(y / this.cell);
    for (let dy = -r; dy <= r; dy += 1) {
      for (let dx = -r; dx <= r; dx += 1) {
        const bucket = this.map.get(this.key(cx + dx, cy + dy));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i += 1) {
          const ddx = x - bucket[i][0];
          const ddy = y - bucket[i][1];
          if (ddx * ddx + ddy * ddy < dSq) return true;
        }
      }
    }
    return false;
  }
}

// Builds centered multi-line single-stroke drone text points
function buildMultiLineTextDrones(lines, centerX, centerY, maxWidth, lineHeight, gapRatio = 0.45) {
  const clean = (lines || [])
    .map((l) => (l || '').toUpperCase().trim().slice(0, 24))
    .filter(Boolean);
  if (!clean.length || lineHeight <= 0) return [];

  // Fit longest line width into maxWidth so phones & laptops never clip
  const charW = 4;
  const charGap = 1.6;
  const maxUnits = Math.max(
    ...clean.map((l) => l.length * charW + Math.max(0, l.length - 1) * charGap),
  );
  const unit = Math.min(lineHeight / 6, maxWidth / Math.max(1, maxUnits));
  const actualLineH = unit * 6;
  const gap = actualLineH * gapRatio;
  const totalH = clean.length * actualLineH + (clean.length - 1) * gap;
  const startY = centerY - totalH / 2;

  const out = [];
  for (let i = 0; i < clean.length; i += 1) {
    const lineTop = startY + i * (actualLineH + gap);
    const pts = buildNameDrones(clean[i], centerX, lineTop, maxWidth, actualLineH);
    for (let j = 0; j < pts.length; j += 1) {
      out.push({ x: pts[j][0], y: pts[j][1], lineIndex: i });
    }
  }
  return out;
}

// Wrap a short message into balanced lines (max ~11 chars per line on narrow phones)
function wrapMessageLines(rawMsg, maxCharsPerLine = 12) {
  const words = (rawMsg || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines = [];
  let current = '';
  for (let i = 0; i < words.length; i += 1) {
    const w = words[i];
    if (!current) current = w;
    else if (current.length + 1 + w.length <= maxCharsPerLine) current += ` ${w}`;
    else {
      lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 3);
}

// True photo colour helper — keeps real RGB without orange boosting or 1.45x channel push
function trueDroneColor(r, g, b, role, relLuma = 1) {
  let cr = r;
  let cg = g;
  let cb = b;

  if (role === 'face' || role === 'skin') {
    // Natural sculptural shading: darken nose sides, under-eyes, smile folds & jawline
    const shade = Math.pow(clamp(relLuma, 0.35, 1.14), 1.32);
    const lift = 1.06;
    cr = r * shade * lift;
    cg = g * shade * lift;
    cb = b * shade * lift;
  } else if (role === 'lip' || role === 'sindoor') {
    // Slightly stronger contrast so lips read unmistakably red/pink and sindoor crimson
    cr = r * 1.24;
    cg = g * 0.96;
    cb = b * 1.04;
  } else if (role === 'teeth') {
    // Brighter warm-white smile teeth so the smile stands out cleanly against skin
    cr = Math.max(r * 1.22, 232);
    cg = Math.max(g * 1.2, 226);
    cb = Math.max(b * 1.2, 220);
  } else if (role === 'eye') {
    // Crisp high-contrast eye-whites next to dark pupil/brow gaps
    cr = Math.min(255, r * 1.18 + 14);
    cg = Math.min(255, g * 1.18 + 14);
    cb = Math.min(255, b * 1.18 + 16);
  } else if (role === 'saree') {
    // Lift deep royal purple slightly so it reads rich purple on black sky
    cr = r * 1.24 + 8;
    cg = g * 1.12;
    cb = b * 1.28 + 14;
  } else if (role === 'gold') {
    // Crisp luminous gold for necklaces & earrings
    cr = r * 1.16 + 10;
    cg = g * 1.14 + 6;
    cb = b * 0.92;
  } else if (role === 'border') {
    // Crisp silver-white embroidered saree border
    cr = r * 1.08 + 10;
    cg = g * 1.08 + 10;
    cb = b * 1.12 + 12;
  } else {
    // Hair & silhouette outline lifted gently against black night sky
    cr = r * 0.95 + 48;
    cg = g * 0.92 + 44;
    cb = b * 0.92 + 42;
  }

  return [Math.round(clamp(cr, 0, 255)), Math.round(clamp(cg, 0, 255)), Math.round(clamp(cb, 0, 255))];
}

// Compute smooth drone budget scaled by screen area (+10% mostly for eye/mouth detail)
// Hard caps: 1,700 on phones (<768px), 2,500 on laptops.
export function getDroneBudgetForViewport(W, H, lowPower = false) {
  const isPhone = W < 768;
  const area = W * H;
  if (isPhone) {
    // ~726 on 360x640, ~792 on 390x844, ~858 on 430x932 (hard cap 1700)
    const phoneBudget = clamp(Math.round((520 + (area / (390 * 844)) * 200) * 1.1), 620, 1700);
    return lowPower ? Math.min(640, phoneBudget) : phoneBudget;
  }
  // ~2002 on 1366x768 (hard cap 2500)
  const laptopBudget = clamp(Math.round((700 + (area / (1366 * 768)) * 1120) * 1.1), 1265, 2500);
  return lowPower ? Math.min(1210, laptopBudget) : laptopBudget;
}

/**
 * Full photo -> drone show layout builder.
 */
export function buildDroneShowScene({
  img,
  name,
  introLines = ['HAPPY', 'BIRTHDAY'],
  afterMessage = '',
  width: W,
  height: H,
  isMobile = false,
  targetDroneCount = null,
}) {
  const horizon = H * 0.965;

  // Step 1: Analyze photo; if person looks small, crop around face & redo once
  let analysis = analyzePhoto(img, null);
  const origW = img.naturalWidth || img.width;
  const origH = img.naturalHeight || img.height;

  if (analysis.face.h < analysis.h * 0.24 && analysis.face.w < analysis.w * 0.26) {
    const sx = origW / analysis.w;
    const sy = origH / analysis.h;
    const fx = analysis.face.x * sx;
    const fy = analysis.face.y * sy;
    const fw = analysis.face.w * sx;
    const fh = analysis.face.h * sy;
    const cropW = fw * 3.6;
    const cropH = fh * 3.3;
    const cropX = clamp(fx + fw / 2 - cropW / 2, 0, Math.max(0, origW - cropW));
    const cropY = clamp(fy - fh * 0.75, 0, Math.max(0, origH - cropH));
    analysis = analyzePhoto(img, {
      x: cropX,
      y: cropY,
      w: Math.min(origW - cropX, cropW),
      h: Math.min(origH - cropY, cropH),
    });
  }

  const { w: AW, h: AH, data, mask, face } = analysis;
  const n = AW * AH;

  // Step 2: Keep RAW photo RGB for true drone colours; use stretched luminance for feature detection
  const subjLumas = [];
  const faceLumasRaw = [];
  const rawRgb = new Float32Array(n * 3);
  const rawLuma = new Float32Array(n);
  const luma = new Float32Array(n);

  for (let i = 0; i < n; i += 1) {
    const o = i * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const L = luminance(r, g, b);
    rawRgb[i * 3] = r;
    rawRgb[i * 3 + 1] = g;
    rawRgb[i * 3 + 2] = b;
    rawLuma[i] = L;
    luma[i] = L;
    if (mask[i]) {
      subjLumas.push(L);
      const x = i % AW;
      const y = (i - x) / AW;
      if (inOval(x, y, face.cx, face.cy, face.rx * 0.5, face.ry * 0.5)) {
        faceLumasRaw.push(L);
      }
    }
  }

  const pLow = percentile(subjLumas, 0.02);
  const pHigh = Math.max(pLow + 0.05, percentile(subjLumas, 0.985));
  const stretchedFace = faceLumasRaw.map((L) => clamp((L - pLow) / (pHigh - pLow), 0.001, 1));
  const f60 = clamp(percentile(stretchedFace, 0.6), 0.06, 0.95);
  const gamma = clamp(Math.log(0.66) / Math.log(f60), 0.45, 2.4);

  for (let i = 0; i < n; i += 1) {
    const stretched = clamp((rawLuma[i] - pLow) / (pHigh - pLow), 0, 1);
    luma[i] = Math.pow(stretched, gamma);
  }

  // Average REAL face colour & brightness in centre half of face oval
  let fr = 0; let fg = 0; let fb = 0; let fl = 0; let rfl = 0; let fc = 0;
  for (let y = 0; y < AH; y += 1) {
    for (let x = 0; x < AW; x += 1) {
      const i = y * AW + x;
      if (!mask[i]) continue;
      if (inOval(x, y, face.cx, face.cy, face.rx * 0.5, face.ry * 0.5)) {
        fr += rawRgb[i * 3];
        fg += rawRgb[i * 3 + 1];
        fb += rawRgb[i * 3 + 2];
        fl += luma[i];
        rfl += rawLuma[i];
        fc += 1;
      }
    }
  }
  const avgFaceR = fc ? fr / fc : 196;
  const avgFaceG = fc ? fg / fc : 158;
  const avgFaceB = fc ? fb / fc : 126;
  const avgFaceL = Math.max(0.3, fc ? fl / fc : 0.65);
  const rawAvgFaceL = Math.max(0.25, fc ? rfl / fc : 0.62);
  const avgFaceColor = trueDroneColor(avgFaceR, avgFaceG, avgFaceB, 'face', 1);

  // Bust shape & skin map (plus semantic clothing/jewellery flags from real RGB)
  const bustMask = new Uint8Array(n);
  const skinMap = new Uint8Array(n);
  let skinArea = 0;
  for (let y = 0; y < AH; y += 1) {
    for (let x = 0; x < AW; x += 1) {
      const i = y * AW + x;
      if (!mask[i]) continue;
      const dx = (x - face.cx) / (AW / 2);
      if (y < AH * 0.985 - AH * 0.06 * dx * dx) {
        bustMask[i] = 1;
        const d = rgbDist(rawRgb[i * 3], rawRgb[i * 3 + 1], rawRgb[i * 3 + 2], avgFaceR, avgFaceG, avgFaceB);
        if (d < 56 && rawLuma[i] > rawAvgFaceL * 0.55) {
          skinMap[i] = 1;
        }
        if (skinMap[i] || inOval(x, y, face.cx, face.cy, face.rx, face.ry)) {
          skinArea += 1;
        }
      }
    }
  }

  // Integral image for 17x17 local average brightness
  const intW = AW + 1;
  const integral = new Float64Array(intW * (AH + 1));
  for (let y = 0; y < AH; y += 1) {
    let rowSum = 0;
    for (let x = 0; x < AW; x += 1) {
      rowSum += luma[y * AW + x];
      integral[(y + 1) * intW + (x + 1)] = integral[y * intW + (x + 1)] + rowSum;
    }
  }
  const localAvg = (cx, cy, half = 8) => {
    const x0 = Math.max(0, cx - half);
    const y0 = Math.max(0, cy - half);
    const x1 = Math.min(AW - 1, cx + half);
    const y1 = Math.min(AH - 1, cy + half);
    const sum =
      integral[(y1 + 1) * intW + (x1 + 1)] -
      integral[y0 * intW + (x1 + 1)] -
      integral[(y1 + 1) * intW + x0] +
      integral[y0 * intW + x0];
    return sum / Math.max(1, (x1 - x0 + 1) * (y1 - y0 + 1));
  };

  // Layout (reserve clean space above skyline & bottom control bar so portrait, name & buttons NEVER overlap!)
  const hasName = Boolean((name || '').trim());
  const isLandscape = W > H;
  const textH = hasName ? Math.min(H * 0.06, W * 0.1) : 0;
  const gap = hasName ? H * 0.022 : 0;
  const controlReserve = isLandscape ? Math.max(H * 0.145, 92) : Math.max(H * 0.155, 114);
  const room = Math.max(160, horizon - controlReserve);
  const scale = Math.min((W * 0.88) / AW, (room - textH - gap) / AH);

  const portraitW = AW * scale;
  const portraitH = AH * scale;
  const spare = Math.max(0, room - portraitH - gap - textH);
  const top = Math.max(H * 0.025, isLandscape ? spare * 0.55 : spare * 0.42);
  const left = (W - portraitW) / 2;

  // Drone spacing scaled by viewport area: keep face dense & thin hair/clothes/background first!
  const isPhone = W < 768;
  const budget = targetDroneCount || getDroneBudgetForViewport(W, H, isMobile);
  const sp = Math.max(
    isPhone ? 7.6 : 5.9,
    Math.sqrt((Math.max(1, skinArea) * scale * scale) / (budget * 0.44 * clamp(portraitW / 900, 0.56, 1))),
  );
  // Face stays ~30% tighter than body/clothes so eyes, brows, nostrils & smile remain razor-sharp
  const faceSp = Math.max(isPhone ? 4.8 : 3.9, sp * 0.66);
  const rad = Math.max(1, Math.round((sp / scale) * 0.4));
  const faceRad = Math.max(1, Math.round((faceSp / scale) * 0.34));
  const maxPortraitDrones = Math.max(460, budget - 60);

  const samplePatch = (px, py, customRad = rad) => {
    let r = 0; let g = 0; let b = 0; let l = 0; let rl = 0;
    let cnt = 0; let skinCnt = 0; let darkCnt = 0; let brightWhiteCnt = 0;
    for (let dy = -customRad; dy <= customRad; dy += 1) {
      const y = py + dy;
      if (y < 0 || y >= AH) continue;
      for (let dx = -customRad; dx <= customRad; dx += 1) {
        const x = px + dx;
        if (x < 0 || x >= AW) continue;
        const i = y * AW + x;
        if (!bustMask[i]) continue;
        r += rawRgb[i * 3];
        g += rawRgb[i * 3 + 1];
        b += rawRgb[i * 3 + 2];
        const lv = luma[i];
        l += lv;
        rl += rawLuma[i];
        cnt += 1;
        if (skinMap[i]) skinCnt += 1;
        if (lv < avgFaceL * 0.38) darkCnt += 1;
        if (lv > Math.min(0.95, avgFaceL * 1.18)) brightWhiteCnt += 1;
      }
    }
    if (!cnt) return null;
    return {
      r: r / cnt,
      g: g / cnt,
      b: b / cnt,
      L: l / cnt,
      rawL: rl / cnt,
      skinRatio: skinCnt / cnt,
      darkRatio: darkCnt / cnt,
      hasEyeWhite: brightWhiteCnt > 0 && darkCnt > 0,
    };
  };

  const hash = new SpatialHash(faceSp);
  const drones = [];
  const hiddenEyeDrones = [];

  const bottomFade = (py) => 0.14 + 0.86 * smoothstep((AH * 0.985 - py) / (AH * 0.2));

  const pushDrone = (px, py, color, baseAlpha, role, extra = {}) => {
    const sx = left + px * scale;
    const sy = top + py * scale;
    drones.push({
      tx: sx,
      ty: sy,
      px,
      py,
      color,
      baseAlpha,
      role, // 'face' | 'skin' | 'lip' | 'sindoor' | 'saree' | 'gold' | 'border' | 'silhouette' | 'hair' | 'name' | 'eyelid'
      side: px < face.cx ? -1 : 1,
      isEye: Boolean(extra.isEye),
      eyelidOnly: Boolean(extra.eyelidOnly),
      stagger: Math.random() * 0.22,
      lx: 0,
      ly: 0,
      gx: 0,
      gy: 0,
      gz: 0,
    });
  };

  // 1) Silhouette edge drones (kept clean as before, using real photo colours)
  for (let y = 1; y < AH - 1; y += 1) {
    for (let x = 1; x < AW - 1; x += 1) {
      const i = y * AW + x;
      if (!bustMask[i]) continue;
      if (y > AH * 0.93) continue;
      const isEdge = !mask[i - 1] || !mask[i + 1] || !mask[i - AW] || !mask[i + AW];
      if (!isEdge) continue;

      const sx = left + x * scale;
      const sy = top + y * scale;
      if (hash.hasCloserThan(sx, sy, 0.95 * sp)) continue;

      const nx = (mask[i + 1] ? 1 : 0) - (mask[i - 1] ? 1 : 0);
      const ny = (mask[i + AW] ? 1 : 0) - (mask[i - AW] ? 1 : 0);
      const ix = clamp(Math.round(x + nx * 2.2 * rad), 0, AW - 1);
      const iy = clamp(Math.round(y + ny * 2.2 * rad), 0, AH - 1);
      const patch = samplePatch(ix, iy) || samplePatch(x, y);
      if (!patch) continue;

      const isSareeEdge = patch.b > patch.g * 1.16 && patch.r > patch.g * 0.85;
      const col = isSareeEdge
        ? trueDroneColor(patch.r, patch.g, patch.b, 'saree')
        : trueDroneColor(patch.r, patch.g, patch.b, 'silhouette');
      hash.add(sx, sy);
      pushDrone(x, y, col, bottomFade(y), 'silhouette');
    }
  }

  // 2a) DENSE Face hex grid — extra 17% tighter spacing in eye/eyebrow & mouth/smile zones
  const detailSp = Math.max(isPhone ? 3.8 : 3.2, faceSp * 0.83);
  const detailRad = Math.max(1, Math.round((detailSp / scale) * 0.34));
  const faceRowStep = faceSp * 0.866;
  const fTop = Math.max(top, top + (face.cy - face.ry * 1.15) * scale);
  const fBot = Math.min(top + portraitH, top + (face.cy + face.ry * 1.08) * scale);
  const fLeft = Math.max(left, left + (face.cx - face.rx * 1.08) * scale);
  const fRight = Math.min(left + portraitW, left + (face.cx + face.rx * 1.08) * scale);

  // Spend the extra ~10% drones primarily inside the face (eye/brow & mouth/smile zones)
  const faceLimit = Math.round(maxPortraitDrones * 0.66);
  const goldLimit = Math.round(maxPortraitDrones * 0.76);
  const skinLimit = Math.round(maxPortraitDrones * 0.82);
  const sareeLimit = Math.round(maxPortraitDrones * 0.92);

  // Pass 2a-i: High-detail eye/eyebrow band & mouth/smile band (~17% closer drones)
  const addDetailBand = (yStartFrac, yEndFrac, halfWFrac, isMouthBand) => {
    const bTop = Math.max(fTop, top + (face.y + face.h * yStartFrac) * scale);
    const bBot = Math.min(fBot, top + (face.y + face.h * yEndFrac) * scale);
    const bLeft = Math.max(fLeft, left + (face.cx - face.w * halfWFrac) * scale);
    const bRight = Math.min(fRight, left + (face.cx + face.w * halfWFrac) * scale);
    const dRowStep = detailSp * 0.866;

    let dRow = 0;
    for (let sy = bTop; sy <= bBot; sy += dRowStep, dRow += 1) {
      const off = dRow % 2 === 1 ? detailSp * 0.5 : 0;
      for (let sx = bLeft + off; sx <= bRight; sx += detailSp) {
        if (drones.length >= faceLimit) return;
        const px = Math.round((sx - left) / scale);
        const py = Math.round((sy - top) / scale);
        if (px < 0 || px >= AW || py < 0 || py >= AH) continue;
        if (!bustMask[py * AW + px]) continue;
        if (!inOval(px, py, face.cx, face.cy, face.rx, face.ry * 1.04)) continue;

        const patch = samplePatch(px, py, detailRad);
        if (!patch) continue;

        const { hue, sat } = rgbToHsv(patch.r, patch.g, patch.b);
        const isLip =
          isMouthBand &&
          (hue < 20 || hue > 326) &&
          sat > 0.22 &&
          patch.r > patch.g * 1.18;
        const isTeeth =
          isMouthBand &&
          !isLip &&
          Math.abs(px - face.cx) <= face.w * 0.24 &&
          patch.rawL > rawAvgFaceL * 0.94 &&
          sat < 0.24;

        // Slightly cleaner & larger gaps for eyes, eyebrows, and smile lines
        if (!isLip && !isTeeth) {
          const avg17 = localAvg(px, py, 8);
          const isDarkFeature =
            patch.darkRatio > 0.2 ||
            patch.L < avg17 * 0.88 ||
            patch.L < avgFaceL * 0.62;
          if (isDarkFeature) {
            if (!isMouthBand && patch.hasEyeWhite) {
              hiddenEyeDrones.push({ px, py });
            }
            continue;
          }
        }

        if (hash.hasCloserThan(sx, sy, 0.7 * detailSp)) continue;
        hash.add(sx, sy);

        const isEye = !isMouthBand && patch.hasEyeWhite;
        const role = isLip ? 'lip' : isTeeth ? 'teeth' : isEye ? 'eye' : 'face';
        const relL = patch.rawL / rawAvgFaceL;
        const col = trueDroneColor(patch.r, patch.g, patch.b, role, relL);
        pushDrone(px, py, col, bottomFade(py), role, { isEye });
      }
    }
  };

  addDetailBand(0.14, 0.5, 0.44, false); // Eye & eyebrow band
  addDetailBand(0.58, 0.92, 0.34, true); // Mouth & smile band

  // Pass 2a-ii: Rest of the face oval + sindoor parting at standard face spacing
  let fRowIdx = 0;
  for (let sy = fTop; sy <= fBot; sy += faceRowStep, fRowIdx += 1) {
    const offset = fRowIdx % 2 === 1 ? faceSp * 0.5 : 0;
    for (let sx = fLeft + offset; sx <= fRight; sx += faceSp) {
      if (drones.length >= faceLimit) break;
      const px = Math.round((sx - left) / scale);
      const py = Math.round((sy - top) / scale);
      if (px < 0 || px >= AW || py < 0 || py >= AH) continue;
      if (!bustMask[py * AW + px]) continue;

      const onFace = inOval(px, py, face.cx, face.cy, face.rx, face.ry * 1.04);
      const onParting =
        py >= face.y - face.h * 0.28 &&
        py <= face.y + face.h * 0.22 &&
        Math.abs(px - face.cx) <= face.w * 0.22;
      if (!onFace && !onParting) continue;

      // Do not fill back over the cleaner gaps left by the eye/brow & mouth/smile detail bands
      const inEyeDetail =
        py >= face.y + face.h * 0.14 &&
        py <= face.y + face.h * 0.5 &&
        Math.abs(px - face.cx) <= face.w * 0.44;
      const inMouthDetail =
        py >= face.y + face.h * 0.58 &&
        py <= face.y + face.h * 0.92 &&
        Math.abs(px - face.cx) <= face.w * 0.34;
      if (inEyeDetail || inMouthDetail) continue;

      const patch = samplePatch(px, py, faceRad);
      if (!patch) continue;

      const { hue, sat } = rgbToHsv(patch.r, patch.g, patch.b);
      const isLip =
        py >= face.y + face.h * 0.6 &&
        py <= face.y + face.h * 0.94 &&
        (hue < 20 || hue > 326) &&
        sat > 0.22 &&
        patch.r > patch.g * 1.18;
      const isSindoor =
        onParting &&
        patch.r > patch.g * 1.45 &&
        patch.r > patch.b * 1.45 &&
        patch.r > 95;

      // Crisp gaps for eyes, eyebrows, bindi, nostrils, mouth lines
      if (onFace && !isLip && !isSindoor) {
        const avg17 = localAvg(px, py, 8);
        const isDarkFeature =
          patch.darkRatio > 0.24 ||
          patch.L < avg17 * 0.86 ||
          patch.L < avgFaceL * 0.6;
        const inEyeBand = py >= face.y + face.h * 0.14 && py <= face.y + face.h * 0.52;
        if (isDarkFeature) {
          if (inEyeBand && patch.hasEyeWhite) {
            hiddenEyeDrones.push({ px, py });
          }
          continue;
        }
      }

      if (hash.hasCloserThan(sx, sy, 0.72 * faceSp)) continue;
      hash.add(sx, sy);

      const inEyeBand = onFace && py >= face.y + face.h * 0.14 && py <= face.y + face.h * 0.52;
      const isEye = inEyeBand && patch.hasEyeWhite;
      const role = isLip ? 'lip' : isSindoor ? 'sindoor' : isEye ? 'eye' : 'face';
      const relL = patch.rawL / rawAvgFaceL;
      const col = trueDroneColor(patch.r, patch.g, patch.b, role, relL);
      pushDrone(px, py, col, bottomFade(py), role, { isEye });
    }
  }

  // 2b) Gold necklaces & earrings (extra luminous detail!)
  const goldStep = sp * 0.82;
  let gRowIdx = 0;
  for (let sy = top + portraitH * 0.44; sy <= top + portraitH * 0.96; sy += goldStep * 0.866, gRowIdx += 1) {
    const offset = gRowIdx % 2 === 1 ? goldStep * 0.5 : 0;
    for (let sx = left + offset; sx <= left + portraitW; sx += goldStep) {
      if (drones.length >= goldLimit) break;
      const px = Math.round((sx - left) / scale);
      const py = Math.round((sy - top) / scale);
      if (px < 0 || px >= AW || py < 0 || py >= AH) continue;
      if (!bustMask[py * AW + px]) continue;

      const patch = samplePatch(px, py, Math.max(1, faceRad));
      if (!patch) continue;
      const isGold =
        patch.r > 160 &&
        patch.g > 120 &&
        patch.b < patch.g * 0.84 &&
        patch.r > patch.b * 1.38 &&
        patch.r - patch.b > 42 &&
        !(inOval(px, py, face.cx, face.cy, face.rx, face.ry));
      // Extra check: avoid flat warm skin by requiring stronger yellow saturation
      if (!isGold || (patch.g - patch.b) < 28) continue;
      if (hash.hasCloserThan(sx, sy, 0.72 * goldStep)) continue;
      hash.add(sx, sy);
      pushDrone(px, py, trueDroneColor(patch.r, patch.g, patch.b, 'gold'), bottomFade(py), 'gold');
    }
  }

  // 2c) Neck & shoulder skin fill at standard spacing
  const rowStep = sp * 0.866;
  let rowIdx = 0;
  for (let sy = top; sy <= top + portraitH; sy += rowStep, rowIdx += 1) {
    const offset = rowIdx % 2 === 1 ? sp * 0.5 : 0;
    for (let sx = left + offset; sx <= left + portraitW; sx += sp) {
      if (drones.length >= skinLimit) break;
      const px = Math.round((sx - left) / scale);
      const py = Math.round((sy - top) / scale);
      if (px < 0 || px >= AW || py < 0 || py >= AH) continue;
      if (!bustMask[py * AW + px]) continue;
      if (inOval(px, py, face.cx, face.cy, face.rx, face.ry * 1.04)) continue;

      const patch = samplePatch(px, py);
      if (!patch || patch.skinRatio <= 0.5) continue;
      if (hash.hasCloserThan(sx, sy, 0.78 * sp)) continue;
      hash.add(sx, sy);
      const relL = patch.rawL / rawAvgFaceL;
      pushDrone(px, py, trueDroneColor(patch.r, patch.g, patch.b, 'skin', relL), bottomFade(py), 'skin');
    }
  }

  // 2d) Royal purple saree fill & crisp silver-white embroidered saree border
  const sareeStep = sp * 1.15;
  let sRowIdx = 0;
  for (let sy = top + portraitH * 0.52; sy <= top + portraitH * 0.96; sy += sareeStep * 0.866, sRowIdx += 1) {
    const offset = sRowIdx % 2 === 1 ? sareeStep * 0.5 : 0;
    for (let sx = left + offset; sx <= left + portraitW; sx += sareeStep) {
      if (drones.length >= sareeLimit) break;
      const px = Math.round((sx - left) / scale);
      const py = Math.round((sy - top) / scale);
      if (px < 0 || px >= AW || py < 0 || py >= AH) continue;
      if (!bustMask[py * AW + px]) continue;

      const patch = samplePatch(px, py);
      if (!patch) continue;
      const { sat } = rgbToHsv(patch.r, patch.g, patch.b);
      const isPurple = patch.b > patch.g * 1.18 && patch.r > patch.g * 0.85 && patch.b > 62;
      const isBorder = py > AH * 0.6 && patch.rawL > 0.56 && sat < 0.28;
      if (!isPurple && !isBorder) continue;

      const minD = isBorder ? 0.8 * sp : 0.96 * sareeStep;
      if (hash.hasCloserThan(sx, sy, minD)) continue;
      hash.add(sx, sy);
      const role = isBorder ? 'border' : 'saree';
      pushDrone(px, py, trueDroneColor(patch.r, patch.g, patch.b, role), bottomFade(py), role);
    }
  }

  // 3) Hair and clothes lines (kept as natural strands!)
  const blurred = new Float32Array(n);
  for (let y = 1; y < AH - 1; y += 1) {
    for (let x = 1; x < AW - 1; x += 1) {
      let sum = 0;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          sum += luma[(y + dy) * AW + (x + dx)];
        }
      }
      blurred[y * AW + x] = sum / 9;
    }
  }

  const gradCandidates = [];
  const gradValues = [];
  for (let y = 2; y < AH - 2; y += 1) {
    for (let x = 2; x < AW - 2; x += 1) {
      const i = y * AW + x;
      if (!bustMask[i]) continue;
      if (skinMap[i] || inOval(x, y, face.cx, face.cy, face.rx, face.ry)) continue;
      const gx = blurred[i + 1] - blurred[i - 1];
      const gy = blurred[i + AW] - blurred[i - AW];
      const g = Math.hypot(gx, gy);
      gradValues.push(g);
      gradCandidates.push({ x, y, g });
    }
  }
  const gradCut = percentile(gradValues, 0.62);
  gradCandidates.sort((a, b) => b.g - a.g);
  for (let k = 0; k < gradCandidates.length; k += 1) {
    if (drones.length >= maxPortraitDrones) break;
    const c = gradCandidates[k];
    if (c.g < gradCut) break;
    const sx = left + c.x * scale;
    const sy = top + c.y * scale;
    if (hash.hasCloserThan(sx, sy, 0.98 * sp)) continue;
    const patch = samplePatch(c.x, c.y);
    if (!patch) continue;

    const { sat } = rgbToHsv(patch.r, patch.g, patch.b);
    const isPurple = patch.b > patch.g * 1.18 && patch.r > patch.g * 0.85 && patch.b > 62;
    const isBorder = c.y > AH * 0.6 && patch.rawL > 0.56 && sat < 0.28;
    const isGold = patch.r > 160 && patch.g > 120 && patch.b < patch.g * 0.84 && patch.g - patch.b > 28;
    const role = isGold ? 'gold' : isBorder ? 'border' : isPurple ? 'saree' : 'hair';
    const col = trueDroneColor(patch.r, patch.g, patch.b, role);
    hash.add(sx, sy);
    pushDrone(c.x, c.y, col, bottomFade(c.y), role === 'hair' ? 'hair' : role);
  }

  // Hidden eyelid drones for realistic blinking
  for (let i = 0; i < hiddenEyeDrones.length; i += 1) {
    const e = hiddenEyeDrones[i];
    pushDrone(e.px, e.py, avgFaceColor, 1, 'eyelid', { eyelidOnly: true });
  }

  // 4) Single-stroke drone name underneath portrait
  const nameTopY = top + portraitH + gap;
  const namePts = buildNameDrones(name, W / 2, nameTopY, W * 0.82, textH);
  for (let i = 0; i < namePts.length; i += 1) {
    const [nx, ny] = namePts[i];
    drones.push({
      tx: nx,
      ty: ny,
      px: (nx - left) / scale,
      py: (ny - top) / scale,
      color: [255, 196, 140],
      baseAlpha: 1,
      role: 'name',
      side: nx < W / 2 ? -1 : 1,
      isEye: false,
      eyelidOnly: false,
      stagger: Math.random() * 0.22,
      lx: 0,
      ly: 0,
      gx: 0,
      gy: 0,
      gz: 0,
    });
  }

  // 5) Launch spots behind skyline (sorted left to right by target x, 10 rows)
  const N = drones.length;
  const sortedByX = drones.map((_, i) => i).sort((a, b) => drones[a].tx - drones[b].tx);
  const rows = 10;
  const cols = Math.max(1, Math.ceil(N / rows));
  for (let rank = 0; rank < N; rank += 1) {
    const d = drones[sortedByX[rank]];
    const row = Math.floor(rank / cols);
    const col = rank % cols;
    d.lx = W * 0.06 + (col / Math.max(1, cols - 1)) * W * 0.88;
    d.ly = H * 0.975 + row * H * 0.0016;
  }

  // 6) Fibonacci sphere globe pairing by Y bands, sorted by X inside each band
  const blockH = portraitH + gap + textH;
  const globeCx = W / 2;
  const globeCy = top + blockH * 0.47;
  const globeR = 0.4 * Math.min(portraitW, blockH);

  const spherePts = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i += 1) {
    const y = N > 1 ? 1 - (i / (N - 1)) * 2 : 0;
    const rr = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    spherePts.push({ x: Math.cos(theta) * rr, y, z: Math.sin(theta) * rr });
  }

  const bandCount = Math.max(1, Math.round(Math.sqrt(N) / 1.4));
  const sortedDronesY = drones.map((_, i) => i).sort((a, b) => drones[a].ty - drones[b].ty);
  const bandSize = Math.ceil(N / bandCount);
  for (let b = 0; b < bandCount; b += 1) {
    const start = b * bandSize;
    const end = Math.min(N, start + bandSize);
    if (start >= end) break;
    const dBand = sortedDronesY.slice(start, end).sort((a, c) => drones[a].tx - drones[c].tx);
    const sBand = spherePts.slice(start, end).sort((a, c) => a.x - c.x);
    for (let k = 0; k < dBand.length; k += 1) {
      const dr = drones[dBand[k]];
      dr.gx = sBand[k].x;
      dr.gy = sBand[k].y;
      dr.gz = sBand[k].z;
    }
  }

  // 7) Assign intro "HAPPY BIRTHDAY" + name text formation targets & after-portrait message targets
  const textCenterY = top + blockH * 0.44;
  const maxTextW = W * 0.84;
  const introBaseLineH = isLandscape ? Math.min(H * 0.11, 78) : Math.min(H * 0.085, 58);
  const cleanIntro = (introLines || []).filter(Boolean);
  const introPts = buildMultiLineTextDrones(
    cleanIntro,
    W / 2,
    hasName ? textCenterY - introBaseLineH * 0.58 : textCenterY,
    maxTextW,
    introBaseLineH,
    0.42,
  );
  const introMaxY = introPts.length
    ? Math.max(...introPts.map((p) => p.y))
    : textCenterY;
  const nameLineH = introBaseLineH * 0.84;
  const nameGap = Math.max(24, introBaseLineH * 0.55);
  const introNamePts = hasName
    ? buildMultiLineTextDrones(
        [name],
        W / 2,
        introMaxY + nameGap + nameLineH / 2,
        maxTextW * 0.72,
        nameLineH,
        0.3,
      )
    : [];
  const fullIntroTargets = [
    ...introPts.map((p) => ({ x: p.x, y: p.y, col: [255, 212, 160] })),
    ...introNamePts.map((p) => ({ x: p.x, y: p.y, col: [255, 166, 206] })),
  ];

  const hasAfterMessage = Boolean((afterMessage || '').trim());
  const msgLines = wrapMessageLines(afterMessage, isLandscape ? 16 : 10);
  const msgLineH = isLandscape ? Math.min(H * 0.1, 72) : Math.min(H * 0.08, 54);
  const msgPts = hasAfterMessage
    ? buildMultiLineTextDrones(msgLines, W / 2, textCenterY, maxTextW, msgLineH, 0.48)
    : [];
  const fullAfterTargets = msgPts.map((p) => ({ x: p.x, y: p.y, col: [255, 198, 218] }));

  // Helper: assign a formation cleanly to drones (extra drones float softly as faint twinkling stars)
  const assignFormation = (targets, keyX, keyY, keyActive, keyCol) => {
    const orderedIdx = drones.map((_, i) => i).sort((a, b) => drones[a].tx - drones[b].tx);
    const tCount = targets.length;
    if (!tCount) {
      for (let i = 0; i < N; i += 1) {
        drones[i][keyX] = drones[i].tx;
        drones[i][keyY] = drones[i].ty;
        drones[i][keyActive] = false;
        drones[i][keyCol] = null;
      }
      return;
    }
    const sortedTargets = [...targets].sort((a, b) => a.x - b.x);
    for (let rank = 0; rank < N; rank += 1) {
      const dr = drones[orderedIdx[rank]];
      if (rank < tCount) {
        const pt = sortedTargets[rank];
        dr[keyX] = pt.x;
        dr[keyY] = pt.y;
        dr[keyActive] = true;
        dr[keyCol] = pt.col;
      } else {
        // Gentle scattered night-sky sparkles around the text (never blocking letters!)
        const frac = (rank - tCount) / Math.max(1, N - tCount);
        const angle = frac * Math.PI * 2 * 7.3;
        const rx = W * (0.34 + ((rank * 17) % 14) * 0.01);
        const ry = room * (0.34 + ((rank * 29) % 14) * 0.01);
        dr[keyX] = clamp(W / 2 + Math.cos(angle) * rx, W * 0.04, W * 0.96);
        dr[keyY] = clamp(textCenterY + Math.sin(angle) * ry, H * 0.04, horizon - controlReserve * 0.7);
        dr[keyActive] = false;
        dr[keyCol] = [255, 226, 200];
      }
    }
  };

  assignFormation(fullIntroTargets, 'ix', 'iy', 'inIntro', 'iCol');
  assignFormation(fullAfterTargets, 'mx', 'my', 'inMsg', 'mCol');

  const faceBox = {
    x: left + (face.cx - face.rx) * scale,
    y: top + (face.cy - face.ry) * scale,
    w: face.rx * 2 * scale,
    h: face.ry * 2 * scale,
    cx: left + face.cx * scale,
    cy: top + face.cy * scale,
    rx: face.rx * scale,
    ry: face.ry * scale,
    bottomY: top + (face.y + face.h) * scale,
    headTopY: top + Math.max(0, face.y - face.h * 0.25) * scale,
  };

  const portraitBox = {
    x: left,
    y: top,
    w: portraitW,
    h: portraitH + gap + textH,
  };

  return {
    drones,
    sp,
    dotRadius: Math.max(1.4, sp * 0.2),
    avgFaceColor,
    faceBox,
    portraitBox,
    globe: { cx: globeCx, cy: globeCy, r: globeR },
    horizon,
    scale,
    hasIntro: fullIntroTargets.length > 0,
    hasAfterMessage: fullAfterTargets.length > 0,
  };
}
