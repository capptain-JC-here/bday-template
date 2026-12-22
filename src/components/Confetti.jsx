import { useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const COLORS = [
  '#ff85b3',
  '#ffb3d1',
  '#c9a8ff',
  '#ffd57e',
  '#ffbfa0',
  '#a6e3ff',
  '#fff0f6',
];

// Deterministic pseudo-random helper in [0, 1) so render stays pure
function seededRand(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Lightweight, GPU-composited pastel confetti burst overlay.
 * Pass an incrementing `burstKey` whenever you want to fire a new burst.
 */
export function Confetti({ burstKey = 0, pieceCount = 46 }) {
  const reduceMotion = useReducedMotion();

  const pieces = useMemo(() => {
    if (!burstKey) return [];
    return Array.from({ length: pieceCount }, (_, i) => {
      const s = burstKey * 100 + i + 1;
      const spreadX = (seededRand(s) - 0.5) * 100; // vw offset
      const startX = 50 + (seededRand(s + 17) - 0.5) * 32;
      const isHeart = i % 5 === 0;
      const isCircle = i % 3 === 0 && !isHeart;
      return {
        id: `${burstKey}-${i}`,
        startX,
        driftX: spreadX,
        color: COLORS[i % COLORS.length],
        width: isCircle ? 9 : isHeart ? 14 : 7 + (i % 5),
        height: isCircle ? 9 : isHeart ? 14 : 12 + (i % 6),
        isCircle,
        isHeart,
        delay: seededRand(s + 31) * 0.45,
        duration: 2.2 + seededRand(s + 47) * 1.4,
        rotate: (seededRand(s + 63) > 0.5 ? 1 : -1) * (240 + seededRand(s + 79) * 480),
      };
    });
  }, [burstKey, pieceCount]);

  if (!burstKey || reduceMotion) return null;

  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden z-50"
      aria-hidden="true"
    >
      {pieces.map((p) => (
        <motion.span
          key={p.id}
          className="absolute top-0 flex items-center justify-center"
          style={{
            left: `${p.startX}vw`,
            width: p.width,
            height: p.height,
            borderRadius: p.isCircle ? '999px' : '3px',
            backgroundColor: p.isHeart ? 'transparent' : p.color,
            color: p.color,
            fontSize: p.isHeart ? 15 : undefined,
          }}
          initial={{ y: -24, x: 0, rotate: 0, opacity: 1, scale: 0.7 }}
          animate={{
            y: ['0vh', '104vh'],
            x: [0, `${p.driftX}vw`],
            rotate: [0, p.rotate],
            opacity: [1, 1, 0],
            scale: [0.8, 1.15, 0.85],
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            ease: [0.22, 0.85, 0.4, 1],
          }}
        >
          {p.isHeart ? '💗' : null}
        </motion.span>
      ))}
    </div>
  );
}
