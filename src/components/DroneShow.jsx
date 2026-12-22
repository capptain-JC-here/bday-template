import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  buildDroneShowScene,
  getDroneBudgetForViewport,
  smootherstep,
} from '../utils/dronePortrait';
import { DroneFireworkAudio } from '../utils/droneAudio';
import { birthdayConfig } from '../config/birthday';

const LOOP_SECONDS = 42;
const PORTRAIT_FORMED_AT = 13.4;
const BLINK_TIMES = [1.2, 5.1, 5.45, 9.6, 13.4];

// Fixed spark palette so fireworks never allocate hsl() strings inside the frame loop
const SPARK_COLORS = [
  'rgb(255, 200, 120)', // 0: gold willow
  'hsl(15, 100%, 64%)',
  'hsl(50, 100%, 64%)',
  'hsl(140, 100%, 64%)',
  'hsl(200, 100%, 64%)',
  'hsl(300, 100%, 64%)',
  'hsl(340, 100%, 64%)',
];

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function mixTowardWhite(rgb, amount) {
  return [
    Math.round(rgb[0] + (255 - rgb[0]) * amount),
    Math.round(rgb[1] + (255 - rgb[1]) * amount),
    Math.round(rgb[2] + (255 - rgb[2]) * amount),
  ];
}

// Quantize RGB into coarse perceptual steps so portraits reuse ~24-32 sprites total
function quantizeColor(rgb) {
  const step = 64;
  const r = clamp(Math.round(rgb[0] / step) * step, 0, 255);
  const g = clamp(Math.round(rgb[1] / step) * step, 0, 255);
  const b = clamp(Math.round(rgb[2] / step) * step, 0, 255);
  return [r, g, b];
}

function makeDroneSprite(rgb) {
  const SIZE = 24;
  const HALF = SIZE / 2;
  const c = document.createElement('canvas');
  c.width = SIZE;
  c.height = SIZE;
  const ctx = c.getContext('2d');

  // Cheap pre-rendered soft glow halo (no runtime shadowBlur)
  const halo = ctx.createRadialGradient(HALF, HALF, 1.2, HALF, HALF, HALF);
  halo.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.48)`);
  halo.addColorStop(0.5, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.18)`);
  halo.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, SIZE, SIZE);

  // Solid crisp circle in shade colour
  ctx.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
  ctx.beginPath();
  ctx.arc(HALF, HALF, 4.4, 0, Math.PI * 2);
  ctx.fill();

  // Gentle inner core (34% white preserves royal purple, gold & red/pink lips)
  const core = mixTowardWhite(rgb, 0.34);
  ctx.fillStyle = `rgb(${core[0]},${core[1]},${core[2]})`;
  ctx.beginPath();
  ctx.arc(HALF, HALF, 2.2, 0, Math.PI * 2);
  ctx.fill();

  return c;
}

// Single pre-rendered radial flash sprite reused across all firework bursts
function makeFlashSprite() {
  const SIZE = 128;
  const HALF = SIZE / 2;
  const c = document.createElement('canvas');
  c.width = SIZE;
  c.height = SIZE;
  const ctx = c.getContext('2d');
  const gr = ctx.createRadialGradient(HALF, HALF, 0, HALF, HALF, HALF);
  gr.addColorStop(0, 'rgba(255, 232, 195, 0.65)');
  gr.addColorStop(0.45, 'rgba(255, 200, 175, 0.22)');
  gr.addColorStop(1, 'rgba(255, 200, 175, 0)');
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, SIZE, SIZE);
  return c;
}

function buildSkyCanvas(W, H, dpr) {
  const c = document.createElement('canvas');
  c.width = Math.round(W * dpr);
  c.height = Math.round(H * dpr);
  const ctx = c.getContext('2d');
  ctx.scale(dpr, dpr);

  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.965);
  sky.addColorStop(0, '#010207');
  sky.addColorStop(1, '#0a0b1a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  return c;
}

function buildSkylineCanvas(W, H, dpr) {
  const c = document.createElement('canvas');
  c.width = Math.round(W * dpr);
  c.height = Math.round(H * dpr);
  const ctx = c.getContext('2d');
  ctx.scale(dpr, dpr);

  const horizon = H * 0.965;
  const glow = ctx.createLinearGradient(0, H * 0.8, 0, horizon);
  glow.addColorStop(0, 'rgba(70, 35, 90, 0)');
  glow.addColorStop(1, 'rgba(90, 45, 80, 0.45)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, H * 0.8, W, horizon - H * 0.8);

  const wScale = clamp(W / 1100, 0.45, 1);
  let x = 0;
  while (x < W) {
    const bw = (18 + Math.random() * 55) * wScale;
    const bh = H * (0.03 + Math.random() * Math.random() * (W > H ? 0.1 : 0.07));
    const topY = horizon - bh;

    ctx.fillStyle = '#030306';
    ctx.fillRect(x, topY, bw + 1, bh);

    if (Math.random() < 0.12) {
      const antH = H * 0.025;
      ctx.fillRect(x + bw * 0.5 - 1, topY - antH, 2, antH);
    }

    for (let wy = topY + 5; wy < horizon - 4; wy += 7) {
      for (let wx = x + 3; wx < x + bw - 4; wx += 6) {
        if (Math.random() < 0.06) {
          const g = Math.round(190 + Math.random() * 50);
          const a = (0.25 + Math.random() * 0.35).toFixed(2);
          ctx.fillStyle = `rgba(255, ${g}, 120, ${a})`;
          ctx.fillRect(wx, wy, 2, 2);
        }
      }
    }

    x += bw;
  }

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, horizon, W, H - horizon + 2);
  return c;
}

// Pack drones into flat typed arrays grouped by quantized sprite ID (~24-32 shades)
function packDroneScene(rawScene) {
  const { drones, avgFaceColor, faceBox, portraitBox, dotRadius: R } = rawScene;
  const N = drones.length;

  const spriteMap = new Map();
  const sprites = [];

  const getSpriteId = (rgb) => {
    const q = quantizeColor(rgb);
    const key = (q[0] << 16) | (q[1] << 8) | q[2];
    let id = spriteMap.get(key);
    if (id !== undefined) return id;
    // Hard cap palette to ~32 unique shades by snapping to closest existing shade if full
    if (sprites.length >= 32) {
      let bestId = 0;
      let bestDist = Infinity;
      for (let i = 0; i < sprites.length; i += 1) {
        const sc = sprites[i].rgb;
        const d = (q[0] - sc[0]) ** 2 + (q[1] - sc[1]) ** 2 + (q[2] - sc[2]) ** 2;
        if (d < bestDist) {
          bestDist = d;
          bestId = i;
        }
      }
      spriteMap.set(key, bestId);
      return bestId;
    }
    id = sprites.length;
    sprites.push({ rgb: q, canvas: makeDroneSprite(q) });
    spriteMap.set(key, id);
    return id;
  };

  // Pre-register avgFaceColor sprite for blinking eyelids
  const avgFaceSpriteId = getSpriteId(avgFaceColor);

  // Assign sprite IDs and sort indices by portrait spriteId for batched drawing
  const order = new Int32Array(N);
  const rawSpriteIds = new Uint16Array(N);
  for (let i = 0; i < N; i += 1) {
    order[i] = i;
    rawSpriteIds[i] = getSpriteId(drones[i].color);
  }
  order.sort((a, b) => rawSpriteIds[a] - rawSpriteIds[b]);

  // Flat typed arrays in bucket-sorted order (zero object access in frame loop!)
  const tx = new Float32Array(N);
  const ty = new Float32Array(N);
  const lx = new Float32Array(N);
  const ly = new Float32Array(N);
  const gx = new Float32Array(N);
  const gy = new Float32Array(N);
  const gz = new Float32Array(N);
  const ix = new Float32Array(N);
  const iy = new Float32Array(N);
  const mx = new Float32Array(N);
  const my = new Float32Array(N);
  const baseAlpha = new Float32Array(N);
  const stagger = new Float32Array(N);
  const invStagger = new Float32Array(N);
  const side = new Int8Array(N);
  const swayWeight = new Float32Array(N);
  const cachedSwayX = new Float32Array(N);
  const cachedSwayY = new Float32Array(N);
  const drawX = new Float32Array(N);
  const drawY = new Float32Array(N);
  const drawA = new Float32Array(N);

  const isFine = new Uint8Array(N);
  const isName = new Uint8Array(N);
  const isEye = new Uint8Array(N);
  const eyelidOnly = new Uint8Array(N);
  const inIntro = new Uint8Array(N);
  const inMsg = new Uint8Array(N);
  const spriteId = new Uint16Array(N);
  const introSpriteId = new Uint16Array(N);
  const msgSpriteId = new Uint16Array(N);

  // Build shade bucket ranges [start, end)
  const bucketStarts = [];
  const bucketEnds = [];
  const bucketSprites = [];

  for (let i = 0; i < N; i += 1) {
    const d = drones[order[i]];
    const sid = rawSpriteIds[order[i]];
    tx[i] = d.tx;
    ty[i] = d.ty;
    lx[i] = d.lx;
    ly[i] = d.ly;
    gx[i] = d.gx;
    gy[i] = d.gy;
    gz[i] = d.gz;
    ix[i] = rawScene.hasIntro ? d.ix : d.tx;
    iy[i] = rawScene.hasIntro ? d.iy : d.ty;
    mx[i] = rawScene.hasAfterMessage ? d.mx : d.tx;
    my[i] = rawScene.hasAfterMessage ? d.my : d.ty;
    baseAlpha[i] = d.baseAlpha;
    stagger[i] = d.stagger;
    invStagger[i] = 1 / Math.max(0.01, 1 - d.stagger);
    side[i] = d.side;

    const fine =
      d.role === 'face' ||
      d.role === 'eye' ||
      d.role === 'lip' ||
      d.role === 'teeth' ||
      d.role === 'sindoor' ||
      d.role === 'gold';
    isFine[i] = fine ? 1 : 0;
    isName[i] = d.role === 'name' ? 1 : 0;
    isEye[i] = d.isEye ? 1 : 0;
    eyelidOnly[i] = d.eyelidOnly ? 1 : 0;
    inIntro[i] = d.inIntro ? 1 : 0;
    inMsg[i] = d.inMsg ? 1 : 0;

    spriteId[i] = sid;
    introSpriteId[i] = d.iCol ? getSpriteId(d.iCol) : sid;
    msgSpriteId[i] = d.mCol ? getSpriteId(d.mCol) : sid;

    // Pre-compute swayWeight ONLY for hair drones (skip face/clothes/name/stars!)
    if (d.role === 'hair') {
      const dist = Math.hypot(
        (d.tx - faceBox.cx) / faceBox.rx,
        (d.ty - faceBox.cy) / faceBox.ry,
      );
      const downW = clamp(
        (d.ty - faceBox.headTopY) / Math.max(1, portraitBox.h * 0.8),
        0,
        1,
      );
      const outW = clamp((dist - 0.9) / 0.5, 0, 1);
      swayWeight[i] = downW * (outW * outW * (3 - 2 * outW));
    } else {
      swayWeight[i] = 0;
    }

    if (bucketSprites.length === 0 || bucketSprites[bucketSprites.length - 1] !== sid) {
      if (bucketStarts.length > 0) bucketEnds.push(i);
      bucketStarts.push(i);
      bucketSprites.push(sid);
    }
  }
  if (bucketStarts.length > 0) bucketEnds.push(N);

  return {
    N,
    tx, ty, lx, ly, gx, gy, gz, ix, iy, mx, my,
    baseAlpha, stagger, invStagger, side, swayWeight,
    cachedSwayX, cachedSwayY, drawX, drawY, drawA,
    isFine, isName, isEye, eyelidOnly, inIntro, inMsg,
    spriteId, introSpriteId, msgSpriteId,
    sprites: sprites.map((s) => s.canvas),
    avgFaceSpriteId,
    bucketStarts,
    bucketEnds,
    bucketSprites,
    dotRadius: R,
    faceBox,
    portraitBox,
    globe: rawScene.globe,
    hasIntro: rawScene.hasIntro,
    hasAfterMessage: rawScene.hasAfterMessage,
  };
}

/**
 * Full-screen 100dvh night-sky Drone Show — tuned for steady 30-60 fps on phones.
 */
export function DroneShow({
  photoSrc = birthdayConfig.droneShow.photoSrc,
  droneName = birthdayConfig.droneShow.name,
  introLines = birthdayConfig.droneShow.introLines,
  afterMessage = birthdayConfig.droneShow.afterMessage,
  audioRef = null,
  onReplay,
}) {
  const canvasRef = useRef(null);
  const ownedAudioRef = useRef(null);
  const [soundOn, setSoundOn] = useState(true);
  const [controlsReady, setControlsReady] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const soundOnRef = useRef(true);
  const jumpRef = useRef(() => {});

  useEffect(() => {
    soundOnRef.current = soundOn;
    const engine = audioRef?.current || ownedAudioRef.current;
    engine?.setEnabled(soundOn);
  }, [soundOn, audioRef]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d', { alpha: false });
    const flashSprite = makeFlashSprite();

    const audio = audioRef?.current || new DroneFireworkAudio();
    if (!audioRef?.current) {
      ownedAudioRef.current = audio;
    }
    audio.setEnabled(soundOnRef.current);

    let disposed = false;
    let rafId = null;
    let resizeTimer = null;
    let isHidden = document.hidden;
    let img = null;
    let packed = null;
    let skyCanvas = null;
    let skyline = null;

    let W = window.innerWidth;
    let H = window.innerHeight;
    let isPhone = W < 768;
    let dpr = Math.min(window.devicePixelRatio || 1, isPhone ? 1.5 : 2);

    let elapsedTotal = 0;
    let lastPerf = performance.now();
    let frameIndex = 0;
    let cachedBlink = 0;
    let nextFireworkIn = 0.7;
    let revealedControls = false;
    let slowFrames = 0;
    let lowPower = false;

    // Pre-allocated typed-array firework pools (zero GC allocations per frame!)
    let maxSparks = isPhone ? 150 : 400;
    const spPool = 400;
    const spX = new Float32Array(spPool);
    const spY = new Float32Array(spPool);
    const spVx = new Float32Array(spPool);
    const spVy = new Float32Array(spPool);
    const spLife = new Float32Array(spPool);
    const spMax = new Float32Array(spPool);
    const spDrag = new Float32Array(spPool);
    const spCol = new Uint8Array(spPool);
    let sparkCount = 0;

    const MAX_ROCKETS = 8;
    const rkSX = new Float32Array(MAX_ROCKETS);
    const rkSY = new Float32Array(MAX_ROCKETS);
    const rkTX = new Float32Array(MAX_ROCKETS);
    const rkTY = new Float32Array(MAX_ROCKETS);
    const rkAge = new Float32Array(MAX_ROCKETS);
    const rkDur = new Float32Array(MAX_ROCKETS);
    const rkCol = new Uint8Array(MAX_ROCKETS);
    const rkRing = new Uint8Array(MAX_ROCKETS);
    let rocketCount = 0;

    const MAX_FLASHES = 5;
    const flX = new Float32Array(MAX_FLASHES);
    const flY = new Float32Array(MAX_FLASHES);
    const flAge = new Float32Array(MAX_FLASHES);
    const flRad = new Float32Array(MAX_FLASHES);
    let flashCount = 0;

    const resizeAndBuild = () => {
      if (disposed || !canvas) return;
      W = Math.max(320, window.innerWidth);
      H = Math.max(400, window.innerHeight);
      isPhone = W < 768;
      dpr = Math.min(window.devicePixelRatio || 1, isPhone ? 1.5 : 2);
      maxSparks = isPhone || lowPower ? 150 : 400;
      if (sparkCount > maxSparks) sparkCount = maxSparks;

      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;

      // Pre-render static sky gradient and skyline ONLY on resize
      skyCanvas = buildSkyCanvas(W, H, dpr);
      skyline = buildSkylineCanvas(W, H, dpr);

      if (img) {
        const targetCount = getDroneBudgetForViewport(W, H, lowPower);
        const rawScene = buildDroneShowScene({
          img,
          name: droneName,
          introLines,
          afterMessage,
          width: W,
          height: H,
          isMobile: isPhone || lowPower,
          targetDroneCount: targetCount,
        });
        packed = packDroneScene(rawScene);
      }
    };

    const handleResize = () => {
      if (resizeTimer) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resizeAndBuild, 140);
    };

    const pickFireworkTarget = () => {
      const horizon = H * 0.965;
      const pad = Math.min(W, H) * 0.1;
      const pBox = packed?.portraitBox;
      for (let attempt = 0; attempt < 24; attempt += 1) {
        const x = W * (0.04 + Math.random() * 0.92);
        const y = horizon * (0.08 + Math.random() * 0.72);
        if (
          pBox &&
          x > pBox.x - pad &&
          x < pBox.x + pBox.w + pad &&
          y > pBox.y - pad &&
          y < pBox.y + pBox.h + pad
        ) {
          continue;
        }
        return [x, y];
      }
      return [Math.random() < 0.5 ? W * 0.1 : W * 0.9, horizon * (0.14 + Math.random() * 0.35)];
    };

    const launchRocket = () => {
      if (!packed || rocketCount >= MAX_ROCKETS) return;
      const [tx, ty] = pickFireworkTarget();
      const idx = rocketCount++;
      rkSX[idx] = tx + (Math.random() - 0.5) * W * 0.08;
      rkSY[idx] = H * 0.965;
      rkTX[idx] = tx;
      rkTY[idx] = ty;
      rkAge[idx] = 0;
      const dur = 0.9 + Math.random() * 0.6;
      rkDur[idx] = dur;
      const isWillow = Math.random() < 0.18;
      rkCol[idx] = isWillow ? 0 : 1 + Math.floor(Math.random() * (SPARK_COLORS.length - 1));
      rkRing[idx] = !isWillow && Math.random() < 0.3 ? 1 : 0;
      audio.playLaunch(tx / W, dur);
    };

    const spawnBurst = (rIdx) => {
      const rx = rkTX[rIdx];
      const ry = rkTY[rIdx];
      const colId = rkCol[rIdx];
      const isWillow = colId === 0;
      const isRing = rkRing[rIdx] === 1;
      const shortSide = Math.min(W, H);

      if (flashCount < (isPhone ? 3 : MAX_FLASHES)) {
        const fi = flashCount++;
        flX[fi] = rx;
        flY[fi] = ry;
        flAge[fi] = 0;
        flRad[fi] = shortSide * 0.24;
      }

      const room = maxSparks - sparkCount;
      const wanted = isPhone || lowPower
        ? 34 + Math.floor(Math.random() * 20)
        : 70 + Math.floor(Math.random() * 36);
      const count = Math.min(room, wanted);
      if (count <= 0) return;

      const baseSpeed = shortSide * (0.2 + Math.random() * 0.11);
      for (let i = 0; i < count; i += 1) {
        const si = sparkCount++;
        const ang = isRing ? (i / count) * Math.PI * 2 : Math.random() * Math.PI * 2;
        const spd = isRing ? baseSpeed : baseSpeed * (0.3 + Math.random() * 0.78);
        spX[si] = rx;
        spY[si] = ry;
        spVx[si] = Math.cos(ang) * spd;
        spVy[si] = Math.sin(ang) * spd;
        spLife[si] = 0;
        spMax[si] = isWillow ? 2.4 + Math.random() * 0.8 : 1.2 + Math.random() * 0.75;
        spDrag[si] = isWillow ? 1.6 : 1.1;
        spCol[si] = colId;
      }

      const distFactor =
        clamp(Math.abs(rx - W / 2) / (W / 2), 0, 1) * 0.65 + (ry / H) * 0.35;
      audio.playBurst(rx / W, isWillow, distFactor);
    };

    jumpRef.current = () => {
      const base = Math.floor(elapsedTotal / LOOP_SECONDS) * LOOP_SECONDS;
      const cur = elapsedTotal % LOOP_SECONDS;
      if (cur < 4.5) elapsedTotal = base + 4.5;
      else if (cur >= 4.5 && cur < 10.2) elapsedTotal = base + 10.2;
      else if (cur >= 35.0) elapsedTotal = base + LOOP_SECONDS + 4.5;
    };

    const handleCanvasClick = () => {
      audio.unlock();
      jumpRef.current();
    };

    const drawFrame = (now) => {
      if (disposed || isHidden) {
        rafId = null;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastPerf) / 1000));
      lastPerf = now;
      elapsedTotal += dt;
      frameIndex += 1;
      const updateSecondary = (frameIndex & 1) === 0; // sway & blink every 2nd frame

      // Adaptive safety net for very low-end phones
      if (dt > 0.04 && !lowPower && packed && packed.N > 620) {
        slowFrames += 1;
        if (slowFrames > 24) {
          lowPower = true;
          resizeAndBuild();
        }
      }

      const t = elapsedTotal % LOOP_SECONDS;
      if (!revealedControls && t >= PORTRAIT_FORMED_AT) {
        revealedControls = true;
        setControlsReady(true);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // 1. Pre-rendered static sky gradient
      if (skyCanvas) {
        ctx.drawImage(skyCanvas, 0, 0, W, H);
      } else {
        ctx.fillStyle = '#010207';
        ctx.fillRect(0, 0, W, H);
      }

      // 2. Fireworks (capped sparks, cheap flash sprite, zero per-frame object allocations)
      nextFireworkIn -= dt;
      if (nextFireworkIn <= 0 && packed) {
        launchRocket();
        if (t >= 11 && t <= 30) {
          if (!isPhone && Math.random() < 0.25) launchRocket();
          nextFireworkIn = isPhone ? 0.8 + Math.random() * 0.7 : 0.45 + Math.random() * 0.55;
        } else {
          nextFireworkIn = isPhone ? 1.4 + Math.random() * 1.1 : 1.0 + Math.random() * 1.2;
        }
      }

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Flashes using single pre-rendered sprite (reduced subtle glow)
      for (let i = flashCount - 1; i >= 0; i -= 1) {
        flAge[i] += dt;
        if (flAge[i] >= 0.55) {
          flashCount -= 1;
          flX[i] = flX[flashCount];
          flY[i] = flY[flashCount];
          flAge[i] = flAge[flashCount];
          flRad[i] = flRad[flashCount];
          continue;
        }
        const rad = flRad[i];
        ctx.globalAlpha = 0.14 * (1 - flAge[i] / 0.55);
        ctx.drawImage(flashSprite, flX[i] - rad, flY[i] - rad, rad * 2, rad * 2);
      }

      // Rising rockets
      ctx.globalAlpha = 1;
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(255, 220, 180, 0.75)';
      ctx.beginPath();
      for (let i = rocketCount - 1; i >= 0; i -= 1) {
        rkAge[i] += dt;
        const p = clamp(rkAge[i] / rkDur[i], 0, 1);
        const ease = 1 - (1 - p) * (1 - p);
        const pPrev = clamp((rkAge[i] - 0.045) / rkDur[i], 0, 1);
        const easePrev = 1 - (1 - pPrev) * (1 - pPrev);
        const x = rkSX[i] + (rkTX[i] - rkSX[i]) * ease;
        const y = rkSY[i] + (rkTY[i] - rkSY[i]) * ease;
        const px = rkSX[i] + (rkTX[i] - rkSX[i]) * easePrev;
        const py = rkSY[i] + (rkTY[i] - rkSY[i]) * easePrev;
        ctx.moveTo(px, py);
        ctx.lineTo(x, y);

        if (p >= 1) {
          spawnBurst(i);
          rocketCount -= 1;
          rkSX[i] = rkSX[rocketCount];
          rkSY[i] = rkSY[rocketCount];
          rkTX[i] = rkTX[rocketCount];
          rkTY[i] = rkTY[rocketCount];
          rkAge[i] = rkAge[rocketCount];
          rkDur[i] = rkDur[rocketCount];
          rkCol[i] = rkCol[rocketCount];
          rkRing[i] = rkRing[rocketCount];
        }
      }
      ctx.stroke();

      // Update sparks in-place (swap-remove dead sparks)
      const gravity = H * 0.09;
      ctx.lineWidth = 1.6;
      for (let i = sparkCount - 1; i >= 0; i -= 1) {
        spLife[i] += dt;
        if (spLife[i] >= spMax[i]) {
          sparkCount -= 1;
          spX[i] = spX[sparkCount];
          spY[i] = spY[sparkCount];
          spVx[i] = spVx[sparkCount];
          spVy[i] = spVy[sparkCount];
          spLife[i] = spLife[sparkCount];
          spMax[i] = spMax[sparkCount];
          spDrag[i] = spDrag[sparkCount];
          spCol[i] = spCol[sparkCount];
          continue;
        }
        const damp = Math.exp(-spDrag[i] * dt);
        spVx[i] *= damp;
        spVy[i] = spVy[i] * damp + gravity * dt;
        spX[i] += spVx[i] * dt;
        spY[i] += spVy[i] * dt;
      }

      // Draw sparks grouped by palette color
      for (let c = 0; c < SPARK_COLORS.length; c += 1) {
        let hasAny = false;
        for (let i = 0; i < sparkCount; i += 1) {
          if (spCol[i] !== c) continue;
          if (!hasAny) {
            ctx.strokeStyle = SPARK_COLORS[c];
            hasAny = true;
          }
          const frac = spLife[i] / spMax[i];
          const a = (1 - frac) ** 1.5;
          ctx.globalAlpha = frac > 0.6 ? a * (0.6 + 0.4 * Math.sin(40 * spLife[i])) : a;
          ctx.beginPath();
          ctx.moveTo(spX[i] - spVx[i] * 0.065, spY[i] - spVy[i] * 0.065);
          ctx.lineTo(spX[i], spY[i]);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      // 3. Drones drawn as pre-rendered sprites grouped by quantized shade bucket
      if (packed) {
        const {
          N, tx, ty, lx, ly, gx, gy, gz, ix, iy, mx, my,
          baseAlpha, stagger, invStagger, side, swayWeight,
          cachedSwayX, cachedSwayY, drawX, drawY, drawA,
          isFine, isName, isEye, eyelidOnly, inIntro, inMsg,
          sprites, introSpriteId, msgSpriteId, avgFaceSpriteId,
          bucketStarts, bucketEnds, bucketSprites,
          dotRadius: R, faceBox, portraitBox, globe, hasIntro, hasAfterMessage,
        } = packed;

        const spriteSize = Math.max(8, R * 5.2);
        const fineSize = Math.max(6.8, R * 4.1);
        const sHalf = spriteSize * 0.5;
        const fHalf = fineSize * 0.5;

        // Update blink only every 2nd frame
        if (updateSecondary && t >= 13.4 && t < 28.4) {
          const bt = elapsedTotal % 15.5;
          let bVal = 0;
          for (let k = 0; k < BLINK_TIMES.length; k += 1) {
            const u = (bt - BLINK_TIMES[k]) / 0.26;
            if (u >= 0 && u <= 1) {
              const cand = Math.pow(Math.sin(Math.PI * u), 0.7);
              if (cand > bVal) bVal = cand;
            }
          }
          cachedBlink = bVal;
        }
        const blink = t >= 13.4 && t < 28.4 ? cachedBlink : 0;

        // Globe rotation
        const rot =
          Math.PI * 2 * (smootherstep((t - 1.4) / 6.0) + smootherstep((t - 34.8) / 6.0));
        const cosR = Math.cos(rot);
        const sinR = Math.sin(rot);

        const breath = 1 + 0.007 * Math.sin((Math.PI * 2 * t) / 4.8);
        const breathLift =
          -portraitBox.h * 0.003 * (0.5 + 0.5 * Math.sin((Math.PI * 2 * t) / 4.8));
        const facePivotX = faceBox.cx;
        const facePivotY = faceBox.bottomY;

        // Determine active phase once per frame
        const inTextHold = (t >= 7.2 && t < 10.2) || (t >= 31.2 && t < 35.0);
        const inPortraitPhase = t >= 10.2 && t < 31.2;

        // Pass A: compute screen position & alpha into typed arrays (zero allocations!)
        for (let i = 0; i < N; i += 1) {
          let x = 0;
          let y = 0;
          let a = 0;

          if (t < 1.2) {
            x = lx[i];
            y = ly[i];
            a = 0.5 * smootherstep((t - stagger[i] * 2.5) / 0.5);
          } else if (t < 4.5) {
            const rx = gx[i] * cosR + gz[i] * sinR;
            const rz = -gx[i] * sinR + gz[i] * cosR;
            const persp = 1 / (1.6 - rz * 0.5);
            const gsx = globe.cx + rx * globe.r * persp * 1.25;
            const gsy = globe.cy + gy[i] * globe.r * persp * 1.25;
            const gBright = 0.35 + 0.65 * ((rz + 1) * 0.5);
            if (t < 3.8) {
              const q = smootherstep(((t - 1.2) / 2.6 - stagger[i]) * invStagger[i]);
              x = lx[i] + (gsx - lx[i]) * q;
              y = ly[i] + (gsy - ly[i]) * q;
              a = 0.5 + (gBright - 0.5) * q;
            } else {
              x = gsx;
              y = gsy;
              a = gBright;
            }
          } else if (t < 7.2) {
            const rx = gx[i] * cosR + gz[i] * sinR;
            const rz = -gx[i] * sinR + gz[i] * cosR;
            const persp = 1 / (1.6 - rz * 0.5);
            const gsx = globe.cx + rx * globe.r * persp * 1.25;
            const gsy = globe.cy + gy[i] * globe.r * persp * 1.25;
            const gBright = 0.35 + 0.65 * ((rz + 1) * 0.5);
            const iAlpha = hasIntro ? (inIntro[i] ? 1 : 0.14) : gBright;
            const q = smootherstep(((t - 4.5) / 2.7 - stagger[i]) * invStagger[i]);
            x = gsx + (ix[i] - gsx) * q;
            y = gsy + (iy[i] - gsy) * q;
            a = gBright + (iAlpha - gBright) * q;
          } else if (t < 10.2) {
            x = ix[i];
            y = iy[i];
            a = hasIntro ? (inIntro[i] ? 1 : 0.16) : 1;
          } else if (t < 13.4) {
            const iAlpha = hasIntro ? (inIntro[i] ? 1 : 0.14) : 1;
            const q = smootherstep(((t - 10.2) / 3.2 - stagger[i]) * invStagger[i]);
            x = ix[i] + (tx[i] - ix[i]) * q;
            y = iy[i] + (ty[i] - iy[i]) * q;
            a = iAlpha + (baseAlpha[i] - iAlpha) * q;
          } else if (t < 28.4) {
            let ptx = tx[i];
            let pty = ty[i];
            if (isName[i] === 0) {
              ptx = facePivotX + (ptx - facePivotX) * breath;
              pty = facePivotY + (pty - facePivotY) * breath + breathLift;
            }
            const sw = swayWeight[i];
            if (sw > 0) {
              if (updateSecondary) {
                cachedSwayX[i] =
                  sw * (3.2 * Math.sin(1.1 * t - ty[i] * 0.011) + Math.sin(2.3 * t + ty[i] * 0.03)) +
                  sw * side[i] * 1.1 * Math.sin(0.55 * t - ty[i] * 0.0055);
                cachedSwayY[i] = sw * 0.6 * Math.sin(1.1 * t - ty[i] * 0.011 + 1.3);
              }
              ptx += cachedSwayX[i];
              pty += cachedSwayY[i];
            }
            x = ptx;
            y = pty;
            a = baseAlpha[i];
          } else if (t < 31.2) {
            const mAlpha = hasAfterMessage ? (inMsg[i] ? 1 : 0.14) : 1;
            const q = smootherstep(((t - 28.4) / 2.8 - stagger[i]) * invStagger[i]);
            x = tx[i] + (mx[i] - tx[i]) * q;
            y = ty[i] + (my[i] - ty[i]) * q;
            a = baseAlpha[i] + (mAlpha - baseAlpha[i]) * q;
          } else if (t < 35.0) {
            x = mx[i];
            y = my[i];
            a = hasAfterMessage ? (inMsg[i] ? 1 : 0.16) : 1;
          } else if (t < 38.0) {
            const rx = gx[i] * cosR + gz[i] * sinR;
            const rz = -gx[i] * sinR + gz[i] * cosR;
            const persp = 1 / (1.6 - rz * 0.5);
            const gsx = globe.cx + rx * globe.r * persp * 1.25;
            const gsy = globe.cy + gy[i] * globe.r * persp * 1.25;
            const gBright = 0.35 + 0.65 * ((rz + 1) * 0.5);
            const mAlpha = hasAfterMessage ? (inMsg[i] ? 1 : 0.14) : gBright;
            const q = smootherstep(((t - 35.0) / 3.0 - stagger[i]) * invStagger[i]);
            x = mx[i] + (gsx - mx[i]) * q;
            y = my[i] + (gsy - my[i]) * q;
            a = mAlpha + (gBright - mAlpha) * q;
          } else if (t < 41.0) {
            const rx = gx[i] * cosR + gz[i] * sinR;
            const rz = -gx[i] * sinR + gz[i] * cosR;
            const persp = 1 / (1.6 - rz * 0.5);
            const gsx = globe.cx + rx * globe.r * persp * 1.25;
            const gsy = globe.cy + gy[i] * globe.r * persp * 1.25;
            const gBright = 0.35 + 0.65 * ((rz + 1) * 0.5);
            const q = smootherstep(((t - 38.0) / 3.0 - stagger[i]) * invStagger[i]);
            x = gsx + (lx[i] - gsx) * q;
            y = gsy + (ly[i] - gsy) * q;
            a = gBright + (0.5 - gBright) * q;
          } else {
            x = lx[i];
            y = ly[i];
            a = 0.5 * (1 - smootherstep((t - 41.0) / 1.0));
          }

          drawX[i] = x;
          drawY[i] = y;
          drawA[i] = a;
        }

        // Pass B: draw grouped by quantized sprite shade for minimal canvas state changes
        if (inTextHold) {
          const isIntroNow = t < 10.2;
          const sidArr = isIntroNow ? introSpriteId : msgSpriteId;
          for (let i = 0; i < N; i += 1) {
            const a = drawA[i];
            if (a <= 0.02) continue;
            ctx.globalAlpha = a;
            ctx.drawImage(sprites[sidArr[i]], drawX[i] - sHalf, drawY[i] - sHalf, spriteSize, spriteSize);
          }
        } else {
          for (let b = 0; b < bucketStarts.length; b += 1) {
            const sprite = sprites[bucketSprites[b]];
            const start = bucketStarts[b];
            const end = bucketEnds[b];
            for (let i = start; i < end; i += 1) {
              if (eyelidOnly[i] === 1) continue; // drawn during blink pass below
              const a = drawA[i];
              if (a <= 0.02) continue;
              const fine = inPortraitPhase && isFine[i] === 1;
              const sz = fine ? fineSize : spriteSize;
              const hlf = fine ? fHalf : sHalf;
              ctx.globalAlpha = a;
              ctx.drawImage(sprite, drawX[i] - hlf, drawY[i] - hlf, sz, sz);
            }
          }

          // Subtle blink overlay ONLY when blinking (single skin sprite!)
          if (blink > 0.04) {
            const skinSprite = sprites[avgFaceSpriteId];
            for (let i = 0; i < N; i += 1) {
              if (eyelidOnly[i] === 0 && isEye[i] === 0) continue;
              ctx.globalAlpha = blink * drawA[i];
              ctx.drawImage(skinSprite, drawX[i] - fHalf, drawY[i] - fHalf, fineSize, fineSize);
            }
          }
        }
        ctx.globalAlpha = 1;
      }

      // 4. Pre-rendered city skyline on top (drawn once on resize)
      if (skyline) {
        ctx.drawImage(skyline, 0, 0, W, H);
      }

      rafId = window.requestAnimationFrame(drawFrame);
    };

    const handleVisibility = () => {
      isHidden = document.hidden;
      if (isHidden) {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
      } else if (!disposed && rafId === null) {
        lastPerf = performance.now();
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    resizeAndBuild();
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      if (disposed) return;
      img = image;
      resizeAndBuild();
    };
    image.onerror = () => {
      if (disposed) return;
      setErrorMsg('Could not load the drone show photo.');
      setControlsReady(true);
    };
    image.src = photoSrc;

    canvas.addEventListener('click', handleCanvasClick);
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    document.addEventListener('visibilitychange', handleVisibility);
    if (!isHidden) {
      rafId = window.requestAnimationFrame(drawFrame);
    }

    return () => {
      disposed = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      canvas.removeEventListener('click', handleCanvasClick);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (ownedAudioRef.current) {
        ownedAudioRef.current.dispose();
        ownedAudioRef.current = null;
      }
    };
  }, [photoSrc, droneName, introLines, afterMessage, audioRef]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6 }}
      className="fixed inset-0 z-50 w-full overflow-hidden bg-[#010207] select-none"
      style={{ height: '100dvh' }}
      role="region"
      aria-label="Birthday drone light show"
    >
      <canvas
        ref={canvasRef}
        className="block w-full h-full cursor-pointer"
        aria-label="Animated birthday drone show. Tap the sky to advance to the next formation."
      />

      {errorMsg && (
        <div className="fixed inset-0 flex items-center justify-center p-6 pointer-events-none">
          <p className="text-white/90 bg-black/60 border border-white/20 rounded-2xl px-5 py-3 text-sm font-semibold">
            {errorMsg}
          </p>
        </div>
      )}

      {/* Minimal controls revealed ONLY after the portrait forms (t >= 13.4 s) */}
      <AnimatePresence>
        {controlsReady && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.55 }}
            className="fixed left-1/2 -translate-x-1/2 flex items-center gap-2.5 rounded-full px-3 py-2 border border-white/15 shadow-2xl"
            style={{
              bottom: 'max(14px, env(safe-area-inset-bottom))',
              backgroundColor: 'rgba(10, 10, 18, 0.56)',
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
            }}
          >
            <button
              type="button"
              onClick={() => setSoundOn((on) => !on)}
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/22 flex items-center justify-center text-white transition flex-shrink-0"
              aria-label={soundOn ? 'Mute firework sound' : 'Unmute firework sound'}
              title={soundOn ? 'Mute sound' : 'Enable sound'}
            >
              {soundOn ? (
                <svg viewBox="0 0 24 24" className="w-5 h-5 fill-white" aria-hidden="true">
                  <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" className="w-5 h-5 fill-white" aria-hidden="true">
                  <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z" />
                </svg>
              )}
            </button>

            <button
              type="button"
              onClick={onReplay}
              className="px-4 h-10 rounded-full bg-white/12 hover:bg-white/24 text-white text-sm font-semibold whitespace-nowrap inline-flex items-center gap-2 transition"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-white" aria-hidden="true">
                <path d="M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z" />
              </svg>
              <span>Replay the surprise</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
