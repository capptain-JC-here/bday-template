import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';

const GLYPHS = ['💗', '✨', '💕', '⭐', '🌸'];

/**
 * Subtle desktop cursor trail & mobile touch sparkle burst.
 * Non-blocking (pointer-events-none) and fully disabled for reduced motion.
 */
export function CursorSparkles() {
  const reduceMotion = useReducedMotion();
  const [particles, setParticles] = useState([]);
  const lastSpawnRef = useRef(0);
  const idRef = useRef(0);

  useEffect(() => {
    if (reduceMotion) return undefined;

    const spawn = (x, y, force = false) => {
      const now = Date.now();
      if (!force && now - lastSpawnRef.current < 85) return;
      lastSpawnRef.current = now;

      const id = ++idRef.current;
      const glyph = GLYPHS[id % GLYPHS.length];
      const offsetX = (Math.random() - 0.5) * 18;
      const size = 11 + (id % 4) * 2.5;

      setParticles((prev) => [
        ...prev.slice(-14),
        { id, x, y, glyph, offsetX, size },
      ]);

      window.setTimeout(() => {
        setParticles((prev) => prev.filter((p) => p.id !== id));
      }, 780);
    };

    const handleMove = (e) => {
      if (e.pointerType === 'mouse') {
        spawn(e.clientX, e.clientY);
      }
    };

    const handleTouch = (e) => {
      const touch = e.touches?.[0];
      if (touch) {
        spawn(touch.clientX, touch.clientY, true);
      }
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('touchstart', handleTouch, { passive: true });

    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('touchstart', handleTouch);
    };
  }, [reduceMotion]);

  if (reduceMotion) return null;

  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden z-50"
      aria-hidden="true"
    >
      <AnimatePresence>
        {particles.map((p) => (
          <motion.span
            key={p.id}
            className="absolute select-none leading-none"
            style={{
              left: p.x,
              top: p.y,
              fontSize: p.size,
              transform: 'translate(-50%, -50%)',
            }}
            initial={{ opacity: 0.9, scale: 0.7, y: 0, x: 0 }}
            animate={{ opacity: 0, scale: 1.2, y: -26, x: p.offsetX }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.72, ease: 'easeOut' }}
          >
            {p.glyph}
          </motion.span>
        ))}
      </AnimatePresence>
    </div>
  );
}
