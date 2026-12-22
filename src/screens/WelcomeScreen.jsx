import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, CalendarHeart, Sparkles } from 'lucide-react';
import { Balloons } from '../components/Balloons';
import { Teddy } from '../components/Teddy';
import { birthdayConfig } from '../config/birthday';

const POP_COLORS = ['#ff85b3', '#cfb6ff', '#ffd57e', '#ffbfa0', '#9ed9ff', '#ffecf4'];
const POP_GLYPHS = ['✨', '💗', '⭐', '🌸'];

// Subtle optional pop/sparkle chime played ONLY after explicit user tap
function playSparkleChime(ctxRef) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!ctxRef.current) ctxRef.current = new AudioCtx();
    const ctx = ctxRef.current;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});

    const now = ctx.currentTime;
    [587.33, 880, 1174.66].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.045);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.045);
      gain.gain.exponentialRampToValueAtTime(0.045, now + idx * 0.045 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.045 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.045);
      osc.stop(now + idx * 0.045 + 0.26);
    });
  } catch {
    // Audio chime is strictly optional
  }
}

export function WelcomeScreen({ onContinue, onTriggerConfetti }) {
  const reduceMotion = useReducedMotion();
  const [bounceCount, setBounceCount] = useState(0);
  const [teddyExcited, setTeddyExcited] = useState(false);
  const [balloonBursts, setBalloonBursts] = useState([]);
  const [poppers, setPoppers] = useState([]);

  const idRef = useRef(0);
  const timersRef = useRef([]);
  const audioCtxRef = useRef(null);

  const schedule = useCallback((fn, delay) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, delay);
    timersRef.current.push(id);
    return id;
  }, []);

  useEffect(() => {
    schedule(() => {
      onTriggerConfetti?.();
    }, 260);

    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, [onTriggerConfetti, schedule]);

  const triggerMagicAt = (clientX, clientY) => {
    playSparkleChime(audioCtxRef);
    setBounceCount((c) => c + 1);
    setTeddyExcited(true);
    schedule(() => setTeddyExcited(false), 1150);

    if (reduceMotion) return;

    const batchId = ++idRef.current;

    // 1. Spawn a cheerful mini-cluster of pastel balloons rising from tap location
    const newBalloons = Array.from({ length: 4 }, (_, i) => ({
      id: `b-${batchId}-${i}`,
      x: clientX + (i - 1.5) * 34 + (Math.random() - 0.5) * 14,
      y: clientY + 14,
      size: 36 + (i % 3) * 8,
      colorIdx: (batchId + i) % 5,
      driftX: (i - 1.5) * 32 + (Math.random() - 0.5) * 24,
      rise: 260 + Math.random() * 190,
      rotate: (i % 2 === 0 ? 1 : -1) * (8 + Math.random() * 10),
      duration: 2.3 + Math.random() * 0.9,
    }));

    setBalloonBursts((prev) => [...prev.slice(-12), ...newBalloons]);
    schedule(() => {
      const ids = new Set(newBalloons.map((b) => b.id));
      setBalloonBursts((prev) => prev.filter((b) => !ids.has(b.id)));
    }, 3400);

    // 2. Spawn localized confetti popper burst (shapes + hearts + stars + sparkles)
    const newPieces = Array.from({ length: 16 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.25;
      const dist = 48 + Math.random() * 78;
      const isGlyph = i % 4 === 0;
      return {
        id: `p-${batchId}-${i}`,
        x: clientX,
        y: clientY,
        dx: Math.cos(angle) * dist,
        dy: Math.sin(angle) * dist - 26,
        rotate: (Math.random() > 0.5 ? 1 : -1) * (140 + Math.random() * 200),
        color: POP_COLORS[i % POP_COLORS.length],
        glyph: isGlyph ? POP_GLYPHS[(batchId + i) % POP_GLYPHS.length] : null,
        isCircle: i % 3 === 0,
      };
    });

    setPoppers((prev) => [...prev.slice(-48), ...newPieces]);
    schedule(() => {
      const ids = new Set(newPieces.map((p) => p.id));
      setPoppers((prev) => prev.filter((p) => !ids.has(p.id)));
    }, 1050);
  };

  const handleAreaClick = (e) => {
    // Do not intercept Continue button or nested interactive buttons
    if (e.target.closest('button')) return;
    triggerMagicAt(e.clientX, e.clientY);
  };

  return (
    <section
      onClick={handleAreaClick}
      className="relative w-full max-w-2xl mx-auto flex flex-col items-center justify-center py-6 sm:py-10 px-2 cursor-pointer"
    >
      {/* Floating ambient & tap-spawned pastel balloons */}
      <Balloons count={7} bursts={balloonBursts} />

      {/* Tap-location confetti popper overlay */}
      {!reduceMotion && poppers.length > 0 && (
        <div className="fixed inset-0 pointer-events-none overflow-hidden z-50" aria-hidden="true">
          {poppers.map((p) => (
            <motion.span
              key={p.id}
              className="fixed flex items-center justify-center leading-none select-none"
              style={{
                left: p.x,
                top: p.y,
                width: p.glyph ? 18 : p.isCircle ? 9 : 8,
                height: p.glyph ? 18 : p.isCircle ? 9 : 13,
                borderRadius: p.isCircle ? '999px' : '2px',
                backgroundColor: p.glyph ? 'transparent' : p.color,
                fontSize: p.glyph ? 16 : undefined,
                marginLeft: -5,
                marginTop: -5,
              }}
              initial={{ x: 0, y: 0, scale: 0.5, opacity: 1, rotate: 0 }}
              animate={{
                x: p.dx,
                y: p.dy + 42,
                scale: [0.6, 1.25, 0.8],
                opacity: [1, 1, 0],
                rotate: p.rotate,
              }}
              transition={{ duration: 0.9, ease: [0.2, 0.85, 0.4, 1] }}
            >
              {p.glyph}
            </motion.span>
          ))}
        </div>
      )}

      <div className="relative z-10 w-full glass-card rounded-[2.2rem] px-6 py-9 sm:px-10 sm:py-12 flex flex-col items-center text-center overflow-hidden">
        {/* Date Pill */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-blush-50 to-lavender-100 border border-pink-200/80 text-xs sm:text-sm font-bold text-rose-deep shadow-2xs"
        >
          <CalendarHeart className="w-4 h-4" />
          {birthdayConfig.birthdayDate}
        </motion.div>

        {/* Big Animated Heading */}
        <motion.h1
          initial={{ opacity: 0, scale: 0.88, y: 14 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 190, damping: 16, delay: 0.1 }}
          className="mt-5 font-display text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight leading-[1.08] bg-gradient-to-r from-rose-vivid via-rose-deep to-plum-600 bg-clip-text text-transparent soft-glow-text"
        >
          HAPPY BIRTHDAY, {birthdayConfig.recipientName}! 🎂
        </motion.h1>

        {/* Supporting Line */}
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="mt-3 font-hand text-3xl sm:text-4xl font-semibold text-cocoa-700"
        >
          {birthdayConfig.welcomeScreen.subheading}
        </motion.p>

        {/* Waving Teddy (jumps excitedly on tap!) */}
        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 18, delay: 0.2 }}
          className="my-4 sm:my-5"
        >
          <Teddy
            mood={teddyExcited ? 'excited' : 'happy'}
            waving={!teddyExcited}
            size={195}
            bounceTrigger={bounceCount}
            ariaLabel={
              teddyExcited
                ? 'Teddy jumping excitedly with birthday joy'
                : 'Happy teddy bear waving for your birthday'
            }
          />
        </motion.div>

        {/* Interactive instruction pill */}
        <motion.p
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.32 }}
          className="mb-5 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/75 border border-pink-200/80 text-xs sm:text-sm font-bold text-rose-deep shadow-2xs"
        >
          <Sparkles className="w-4 h-4" />
          <span>Tap anywhere to make a little birthday magic! ✨</span>
        </motion.p>

        {/* Continue Button */}
        <motion.button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setBounceCount((c) => c + 1);
            onContinue?.();
          }}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          className="btn-pink inline-flex items-center gap-2 px-8 py-4 rounded-full font-display text-lg font-bold"
        >
          <span>{birthdayConfig.welcomeScreen.ctaLabel}</span>
          <ArrowRight className="w-5 h-5" />
        </motion.button>
      </div>
    </section>
  );
}
