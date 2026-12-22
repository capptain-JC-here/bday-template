import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';

/**
 * Interactive pastel birthday cake with individually tappable candles,
 * flickering flames, curly rising smoke puffs, and smooth glow dimming.
 */
export function BirthdayCake({
  candlesLit = [true, true, true, true, true],
  onExtinguishCandle,
  isBlowing = false,
}) {
  const reduceMotion = useReducedMotion();
  const count = candlesLit.length;
  const litCount = candlesLit.filter(Boolean).length;
  const glowRatio = count > 0 ? litCount / count : 0;

  // Compute balanced x positions across the cake top
  const candlePositions = candlesLit.map((_, i) => {
    if (count === 1) return 150;
    const start = 82;
    const end = 218;
    return start + (i * (end - start)) / (count - 1);
  });

  const candleColors = ['#ff99c2', '#cbb2fe', '#ffcf86', '#9ed9ff', '#ffa8a8'];

  return (
    <div className="relative flex items-center justify-center w-full max-w-[330px] mx-auto select-none">
      {/* Dynamic ambient candlelight halo */}
      <motion.div
        className="absolute -top-6 left-1/2 -translate-x-1/2 w-64 h-44 rounded-full pointer-events-none blur-2xl"
        animate={{
          opacity: glowRatio * 0.65,
          scale: 0.8 + glowRatio * 0.3,
        }}
        transition={{ duration: 0.6 }}
        style={{
          background:
            'radial-gradient(circle, rgba(255,214,122,0.85) 0%, rgba(255,172,202,0.35) 55%, rgba(255,172,202,0) 80%)',
        }}
        aria-hidden="true"
      />

      <svg
        viewBox="0 0 300 245"
        className="relative z-10 w-full h-auto overflow-visible drop-shadow-[0_18px_30px_rgba(165,88,120,0.22)]"
        role="group"
        aria-label="Interactive birthday cake with candles"
      >
        <defs>
          <linearGradient id="cake-top" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fff8ef" />
            <stop offset="100%" stopColor="#ffe8f1" />
          </linearGradient>
          <linearGradient id="cake-body-top" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffc0d9" />
            <stop offset="100%" stopColor="#ff9bc4" />
          </linearGradient>
          <linearGradient id="cake-body-bottom" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fde9d8" />
            <stop offset="100%" stopColor="#f9d5bc" />
          </linearGradient>
          <linearGradient id="cake-plate" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#f2e2eb" />
          </linearGradient>
          <radialGradient id="flame-outer" cx="50%" cy="70%" r="60%">
            <stop offset="0%" stopColor="#fff8c4" />
            <stop offset="55%" stopColor="#ffc44d" />
            <stop offset="100%" stopColor="#ff7c5c" />
          </radialGradient>
        </defs>

        {/* Ground shadow */}
        <ellipse cx="150" cy="226" rx="124" ry="12" fill="#d9a1b8" opacity="0.26" />

        {/* Plate */}
        <ellipse cx="150" cy="215" rx="126" ry="16" fill="url(#cake-plate)" stroke="#f5d9e6" strokeWidth="2" />
        <ellipse cx="150" cy="211" rx="108" ry="10" fill="#fffafd" opacity="0.8" />

        {/* Lower cake tier */}
        <rect x="48" y="152" width="204" height="58" rx="18" fill="url(#cake-body-bottom)" />
        {/* Lower strawberry cream ribbon */}
        <path
          d="M48 180 Q74 192 98 180 Q124 192 150 180 Q176 192 202 180 Q226 192 252 180 L252 188 Q226 200 202 188 Q176 200 150 188 Q124 200 98 188 Q74 200 48 188 Z"
          fill="#ff9ec5"
          opacity="0.72"
        />

        {/* Upper cake tier */}
        <rect x="64" y="106" width="172" height="56" rx="16" fill="url(#cake-body-top)" />

        {/* Frosting drip top */}
        <path
          d="M64 118 Q64 102 82 102 L218 102 Q236 102 236 118 L236 128 Q226 142 216 128 Q208 122 200 132 Q190 144 180 129 Q170 119 158 134 Q150 145 140 131 Q130 121 120 130 Q108 143 96 128 Q84 118 76 131 Q68 140 64 126 Z"
          fill="url(#cake-top)"
        />

        {/* Top ellipse rim */}
        <ellipse cx="150" cy="108" rx="84" ry="12" fill="#fffaf3" opacity="0.9" />

        {/* Cute pastel sprinkles */}
        <g>
          <rect x="92" y="140" width="9" height="4" rx="2" transform="rotate(-18 92 140)" fill="#fff2a6" />
          <rect x="132" y="145" width="9" height="4" rx="2" transform="rotate(24 132 145)" fill="#d6c2ff" />
          <rect x="174" y="141" width="9" height="4" rx="2" transform="rotate(-22 174 141)" fill="#b2e6ff" />
          <rect x="206" y="146" width="8" height="4" rx="2" transform="rotate(14 206 146)" fill="#fff2a6" />
          <rect x="82" y="168" width="9" height="4" rx="2" transform="rotate(16 82 168)" fill="#f472a0" />
          <rect x="150" y="167" width="9" height="4" rx="2" transform="rotate(-12 150 167)" fill="#c9aeff" />
          <rect x="214" y="169" width="9" height="4" rx="2" transform="rotate(28 214 169)" fill="#f472a0" />
        </g>

        {/* Cute tiny strawberries along base */}
        {[82, 150, 218].map((cx) => (
          <g key={cx} transform={`translate(${cx} 201)`}>
            <ellipse cx="0" cy="0" rx="8" ry="7" fill="#ff6f9b" />
            <path d="M-5 -6 L0 -2 L5 -6 L2 -9 L0 -6 L-2 -9 Z" fill="#82c98d" />
            <circle cx="-2.5" cy="-1" r="1" fill="#ffe0ea" />
            <circle cx="2.5" cy="1" r="1" fill="#ffe0ea" />
          </g>
        ))}

        {/* Interactive Candles */}
        {candlePositions.map((cx, i) => {
          const isLit = candlesLit[i];
          const color = candleColors[i % candleColors.length];
          return (
            <g
              key={i}
              className={isLit ? 'cursor-pointer' : 'cursor-default'}
              onClick={() => isLit && onExtinguishCandle?.(i)}
              role="button"
              tabIndex={isLit ? 0 : -1}
              aria-label={isLit ? `Tap to blow out candle ${i + 1}` : `Candle ${i + 1} is out`}
              onKeyDown={(e) => {
                if (isLit && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  onExtinguishCandle?.(i);
                }
              }}
            >
              {/* Generous invisible hit target for easy mobile tapping */}
              <rect x={cx - 16} y="24" width="32" height="84" fill="transparent" />

              {/* Candle stick */}
              <rect
                x={cx - 5.5}
                y="62"
                width="11"
                height="46"
                rx="4.5"
                fill={color}
                stroke="#ffffff"
                strokeWidth="1.2"
              />
              {/* Diagonal candy stripes */}
              <path
                d={`M${cx - 4.5} 74 L${cx + 4.5} 68 M${cx - 4.5} 87 L${cx + 4.5} 81 M${cx - 4.5} 100 L${cx + 4.5} 94`}
                stroke="#ffffff"
                strokeWidth="2.4"
                opacity="0.6"
                strokeLinecap="round"
              />
              {/* Wick */}
              <line x1={cx} y1="54" x2={cx} y2="62" stroke="#5b3b34" strokeWidth="2.2" strokeLinecap="round" />

              {/* Lit Flame anchored strictly to wick tip (cx, 54) */}
              <g transform={`translate(${cx}, 54)`}>
                <AnimatePresence>
                  {isLit && (
                    <motion.g
                      key={`flame-${i}`}
                      initial={{ scale: 0, opacity: 0 }}
                      animate={
                        isBlowing && !reduceMotion
                          ? { scaleX: 1.15, scaleY: 0.72, rotate: 34, opacity: 0.88 }
                          : { scale: 1, rotate: 0, opacity: 1 }
                      }
                      exit={{ scale: 0, y: -4, opacity: 0, transition: { duration: 0.25 } }}
                      style={{ transformOrigin: '0px 0px' }}
                    >
                      <circle cx="0" cy="-10" r="14" fill="#ffe17d" opacity="0.36" />
                      <g
                        className={reduceMotion ? '' : 'animate-flame'}
                        style={{ transformOrigin: '0px 0px' }}
                      >
                        <path
                          d="M0 -26 C-9 -14 -8 0 0 2 C8 0 9 -14 0 -26 Z"
                          fill="url(#flame-outer)"
                        />
                        <path
                          d="M0 -15 C-3.6 -9 -3.2 -1 0 0 C3.2 -1 3.6 -9 0 -15 Z"
                          fill="#fffef0"
                        />
                      </g>
                    </motion.g>
                  )}
                </AnimatePresence>

                {/* Natural curling rising smoke wisps when extinguished */}
                <AnimatePresence>
                  {!isLit && !reduceMotion && (
                    <motion.g
                      key={`smoke-${i}`}
                      initial={{ opacity: 0.82, y: 0, scale: 0.55 }}
                      animate={{
                        opacity: [0.78, 0.45, 0],
                        y: -44,
                        scale: [0.6, 1.15, 1.45],
                        x: i % 2 === 0 ? [0, 6, -4, 5] : [0, -6, 5, -4],
                      }}
                      transition={{ duration: 1.85, ease: 'easeOut' }}
                      style={{ transformOrigin: '0px 0px' }}
                    >
                      <path
                        d={
                          i % 2 === 0
                            ? 'M0 -2 Q-7 -12 2 -22 Q9 -31 1 -40'
                            : 'M0 -2 Q7 -12 -2 -22 Q-9 -31 -1 -40'
                        }
                        fill="none"
                        stroke="#ded1db"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                      />
                      <circle cx={i % 2 === 0 ? 3 : -3} cy="-14" r="4" fill="#ece2ea" />
                      <circle cx={i % 2 === 0 ? -2 : 2} cy="-26" r="3.4" fill="#f3ebf1" />
                    </motion.g>
                  )}
                </AnimatePresence>
              </g>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
