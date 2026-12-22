import { useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const PALETTE = [
  { fill: '#ff9ec5', shine: '#ffd6e8', string: '#e88db2' }, // pastel pink
  { fill: '#cfb6ff', shine: '#efe5ff', string: '#b395ed' }, // lavender
  { fill: '#ffcaa6', shine: '#ffe9d9', string: '#e8aa82' }, // peach
  { fill: '#ffeeb8', shine: '#fff9e6', string: '#dec683' }, // cream
  { fill: '#a9dcff', shine: '#e0f3ff', string: '#83bee8' }, // soft blue
];

function BalloonSVG({ fill, shine, string, size = 46 }) {
  return (
    <svg
      width={size}
      height={size * 1.65}
      viewBox="0 0 60 100"
      className="overflow-visible drop-shadow-[0_10px_14px_rgba(166,102,138,0.16)]"
      aria-hidden="true"
    >
      {/* Gentle curved string */}
      <path
        d="M30 58 Q24 72 32 82 Q36 89 29 98"
        fill="none"
        stroke={string}
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.72"
      />
      {/* Tiny knot */}
      <polygon points="27,57 33,57 30,61" fill={fill} />
      {/* Main balloon body */}
      <ellipse cx="30" cy="30" rx="22" ry="26" fill={fill} />
      {/* Soft bottom shading */}
      <path
        d="M12 40 Q30 58 48 40 Q42 56 30 56 Q18 56 12 40 Z"
        fill="#000000"
        opacity="0.06"
      />
      {/* Glossy highlight crescent */}
      <ellipse
        cx="21"
        cy="20"
        rx="5.5"
        ry="10"
        transform="rotate(24 21 20)"
        fill={shine}
        opacity="0.82"
      />
      <circle cx="17" cy="32" r="2.2" fill={shine} opacity="0.65" />
    </svg>
  );
}

/**
 * Ambient floating pastel balloons for celebration screens (Welcome & Finale).
 * Optional `bursts` array spawns temporary balloons rising from user tap coordinates.
 */
export function Balloons({ count = 7, bursts = [] }) {
  const reduceMotion = useReducedMotion();

  const ambient = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const color = PALETTE[i % PALETTE.length];
        const leftSpots = [6, 16, 28, 72, 82, 91, 42, 60];
        return {
          id: i,
          left: `${leftSpots[i % leftSpots.length]}%`,
          size: 38 + (i % 3) * 10,
          duration: 12 + (i % 4) * 2.8,
          delay: (i * 1.9) % 8,
          sway: i % 2 === 0 ? 18 : -18,
          opacity: 0.72,
          color,
        };
      }),
    [count],
  );

  if (reduceMotion) {
    return (
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-[2]" aria-hidden="true">
        {ambient.slice(0, 4).map((b, i) => (
          <div
            key={b.id}
            className="absolute opacity-60"
            style={{ left: b.left, top: `${18 + i * 16}%` }}
          >
            <BalloonSVG {...b.color} size={b.size} />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-[2]" aria-hidden="true">
      {/* Gentle continuous background balloons */}
      {ambient.map((b) => (
        <motion.div
          key={`amb-${b.id}`}
          className="absolute -bottom-28"
          style={{ left: b.left, opacity: b.opacity }}
          animate={{
            y: ['0vh', '-128vh'],
            x: [0, b.sway, -b.sway * 0.6, b.sway * 0.4, 0],
            rotate: [-5, 5, -4, 4, 0],
          }}
          transition={{
            duration: b.duration,
            delay: b.delay,
            repeat: Infinity,
            ease: 'linear',
          }}
        >
          <BalloonSVG {...b.color} size={b.size} />
        </motion.div>
      ))}

      {/* Tap-spawned celebration balloons */}
      {bursts.map((b) => (
        <motion.div
          key={b.id}
          className="fixed"
          style={{ left: b.x, top: b.y, marginLeft: -b.size / 2, marginTop: -b.size }}
          initial={{ y: 0, x: 0, scale: 0.25, opacity: 0 }}
          animate={{
            y: [0, -b.rise],
            x: [0, b.driftX],
            scale: [0.35, 1.05, 0.96],
            rotate: [0, b.rotate],
            opacity: [0, 0.96, 0.92, 0],
          }}
          transition={{ duration: b.duration, ease: [0.22, 0.8, 0.35, 1] }}
        >
          <BalloonSVG {...PALETTE[b.colorIdx % PALETTE.length]} size={b.size} />
        </motion.div>
      ))}
    </div>
  );
}
