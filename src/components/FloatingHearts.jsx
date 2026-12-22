import { useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/**
 * Ambient pastel floating hearts, stars, and soft glowing bokeh dots.
 */
export function FloatingHearts({ theme = 'pastel', count = 16 }) {
  const reduceMotion = useReducedMotion();

  const items = useMemo(() => {
    const glyphs =
      theme === 'finale'
        ? ['💗', '✨', '💛', '💜', '⭐', '💕']
        : ['💗', '✨', '🌸', '💕', '⭐', '♡'];
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      left: `${4 + ((i * 19 + (i % 3) * 7) % 92)}%`,
      top: `${6 + ((i * 23 + (i % 4) * 11) % 86)}%`,
      size: 13 + (i % 4) * 6,
      duration: 5.5 + (i % 5) * 1.4,
      delay: (i * 0.45) % 4,
      glyph: glyphs[i % glyphs.length],
      opacity: theme === 'finale' ? 0.55 + (i % 3) * 0.14 : 0.25 + (i % 3) * 0.14,
      driftX: i % 2 === 0 ? 12 : -12,
    }));
  }, [count, theme]);

  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden z-0"
      aria-hidden="true"
    >
      {/* Dreamy radial pastel blobs */}
      <div
        className={`absolute -top-24 -left-24 w-72 h-72 sm:w-96 sm:h-96 rounded-full blur-3xl ${
          theme === 'finale' ? 'bg-fuchsia-200/50' : 'bg-pink-200/50'
        }`}
      />
      <div
        className={`absolute top-1/3 -right-24 w-72 h-72 sm:w-96 sm:h-96 rounded-full blur-3xl ${
          theme === 'finale' ? 'bg-violet-300/45' : 'bg-purple-200/45'
        }`}
      />
      <div
        className={`absolute -bottom-24 left-1/4 w-72 h-72 sm:w-96 sm:h-96 rounded-full blur-3xl ${
          theme === 'finale' ? 'bg-amber-200/40' : 'bg-orange-100/60'
        }`}
      />

      {items.map((item) => (
        <motion.span
          key={item.id}
          className="absolute select-none leading-none"
          style={{
            left: item.left,
            top: item.top,
            fontSize: item.size,
            opacity: item.opacity,
          }}
          animate={
            reduceMotion
              ? undefined
              : {
                  y: [0, -24, 0],
                  x: [0, item.driftX, 0],
                  rotate: [-8, 8, -8],
                  scale: [0.95, 1.08, 0.95],
                }
          }
          transition={{
            duration: item.duration,
            delay: item.delay,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        >
          {item.glyph}
        </motion.span>
      ))}
    </div>
  );
}
