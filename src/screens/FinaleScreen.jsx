import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Balloons } from '../components/Balloons';
import { Teddy } from '../components/Teddy';
import { birthdayConfig } from '../config/birthday';

const FIREWORKS = [
  { x: '16%', y: '22%', color: '#ff8cc1', delay: 0.2 },
  { x: '84%', y: '18%', color: '#c8a6ff', delay: 0.9 },
  { x: '24%', y: '68%', color: '#ffd573', delay: 1.6 },
  { x: '78%', y: '60%', color: '#ff9ec4', delay: 2.3 },
];

const RAYS = Array.from({ length: 10 }, (_, i) => i * 36);

export function FinaleScreen({ onContinue, onTriggerConfetti }) {
  const reduceMotion = useReducedMotion();
  const [bounceCount, setBounceCount] = useState(0);

  useEffect(() => {
    const id = window.setTimeout(() => {
      onTriggerConfetti?.();
    }, 350);
    return () => window.clearTimeout(id);
  }, [onTriggerConfetti]);

  return (
    <section className="w-full max-w-2xl mx-auto flex flex-col items-center justify-center py-6 sm:py-10 px-2 relative">
      {/* Gentle floating pastel balloons */}
      <Balloons count={8} />

      {/* Subtle Pastel Firework Bursts */}
      {!reduceMotion && (
        <div
          className="fixed inset-0 pointer-events-none overflow-hidden z-[1]"
          aria-hidden="true"
        >
          {FIREWORKS.map((fw, idx) => (
            <div
              key={idx}
              className="absolute"
              style={{ left: fw.x, top: fw.y }}
            >
              {RAYS.map((angle) => (
                <motion.span
                  key={angle}
                  className="absolute block w-1.5 h-3.5 rounded-full"
                  style={{
                    backgroundColor: fw.color,
                    transformOrigin: 'center 28px',
                    rotate: `${angle}deg`,
                  }}
                  initial={{ scale: 0, opacity: 0, y: 0 }}
                  animate={{
                    scale: [0, 1.15, 0.4],
                    opacity: [0, 0.9, 0],
                    y: [0, -34, -46],
                  }}
                  transition={{
                    duration: 1.8,
                    delay: fw.delay,
                    repeat: Infinity,
                    repeatDelay: 2.2,
                    ease: 'easeOut',
                  }}
                />
              ))}
            </div>
          ))}
        </div>
      )}

      {/* Main Finale Card */}
      <div className="relative z-10 w-full rounded-[2.4rem] px-6 py-9 sm:px-11 sm:py-12 flex flex-col items-center text-center border-2 border-white/90 bg-gradient-to-br from-[#fff3f8]/86 via-[#f6ecff]/84 to-[#fff0e8]/84 backdrop-blur-xl shadow-[0_26px_65px_-20px_rgba(186,102,168,0.38)]">
        <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/80 border border-purple-200/80 text-xs sm:text-sm font-bold text-plum-600 shadow-2xs">
          <Sparkles className="w-4 h-4 text-blush-400" />
          With all the warmth in the world
        </span>

        {/* Teddy waving & blowing a heart kiss */}
        <div className="my-4">
          <Teddy
            mood="heartKiss"
            waving
            size={200}
            bounceTrigger={bounceCount}
            ariaLabel="Teddy waving and blowing a pink heart kiss"
          />
        </div>

        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="font-display text-3xl sm:text-5xl font-bold leading-tight bg-gradient-to-r from-rose-vivid via-rose-deep to-plum-600 bg-clip-text text-transparent soft-glow-text"
        >
          {birthdayConfig.finaleScreen.heading}
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.18 }}
          className="mt-4 max-w-lg text-base sm:text-lg font-medium text-cocoa-700 leading-relaxed"
        >
          {birthdayConfig.finaleScreen.message}
        </motion.p>

        <motion.p
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.35, type: 'spring' }}
          className="mt-5 font-hand text-3xl sm:text-4xl font-bold text-rose-deep"
        >
          {birthdayConfig.finaleScreen.closing}
        </motion.p>

        {/* Continue button to the final gift box */}
        <motion.button
          type="button"
          onClick={() => {
            setBounceCount((c) => c + 1);
            onContinue?.();
          }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.96 }}
          className="mt-7 btn-pink inline-flex items-center gap-2 px-8 py-4 rounded-full font-display text-base sm:text-lg font-bold"
        >
          <span>{birthdayConfig.finaleScreen.ctaLabel}</span>
          <ArrowRight className="w-5 h-5" />
        </motion.button>
      </div>
    </section>
  );
}
