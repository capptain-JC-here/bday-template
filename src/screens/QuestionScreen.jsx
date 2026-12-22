import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Teddy } from '../components/Teddy';
import { birthdayConfig } from '../config/birthday';

// Safe offset spots inside the playground so NO never blocks YES or leaves viewport
const SAFE_SPOTS = [
  { x: 64, y: -56 },
  { x: -64, y: -56 },
  { x: 78, y: 42 },
  { x: -78, y: 42 },
  { x: 0, y: 66 },
  { x: 86, y: -12 },
  { x: -86, y: -12 },
];

export function QuestionScreen({ onYes, onTriggerConfetti }) {
  const containerRef = useRef(null);
  const yesTimerRef = useRef(null);
  const [noAttempts, setNoAttempts] = useState(0);
  const [noOffset, setNoOffset] = useState({ x: 0, y: 0 });
  const [isCrying, setIsCrying] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [spotIndex, setSpotIndex] = useState(-1);
  const [bounceCount, setBounceCount] = useState(0);

  useEffect(() => {
    return () => {
      if (yesTimerRef.current !== null) {
        window.clearTimeout(yesTimerRef.current);
        yesTimerRef.current = null;
      }
    };
  }, []);

  const dodgeNoButton = (e) => {
    if (accepted) return;
    if (e?.type === 'touchstart') {
      e.preventDefault();
    }

    setIsCrying(true);
    setNoAttempts((c) => c + 1);
    setBounceCount((c) => c + 1);

    // Clamp dynamically to the container width so it never escapes mobile screens
    const rect = containerRef.current?.getBoundingClientRect();
    const maxSafeX = rect ? Math.max(42, Math.min(92, rect.width / 2 - 74)) : 70;

    let nextIdx = (spotIndex + 1 + Math.floor(Math.random() * 2)) % SAFE_SPOTS.length;
    if (nextIdx === spotIndex) {
      nextIdx = (spotIndex + 1) % SAFE_SPOTS.length;
    }
    setSpotIndex(nextIdx);
    const chosen = SAFE_SPOTS[nextIdx];
    const clampedX = Math.max(-maxSafeX, Math.min(maxSafeX, chosen.x));

    setNoOffset({ x: clampedX, y: chosen.y });
  };

  const handleYesClick = () => {
    if (accepted) return;
    setAccepted(true);
    setIsCrying(false);
    setBounceCount((c) => c + 1);
    onTriggerConfetti?.();

    yesTimerRef.current = window.setTimeout(() => {
      yesTimerRef.current = null;
      onYes?.();
    }, 1550);
  };

  const cryingText =
    birthdayConfig.questionScreen.cryingLines[
      (noAttempts - 1) % birthdayConfig.questionScreen.cryingLines.length
    ];

  return (
    <section className="w-full max-w-lg mx-auto flex flex-col items-center justify-center py-4 sm:py-6 px-2">
      <div className="w-full glass-card rounded-[2rem] p-6 sm:p-9 flex flex-col items-center text-center relative overflow-hidden">
        {/* Teddy Mascot */}
        <Teddy
          mood={accepted ? 'dancing' : isCrying ? 'crying' : 'emotional'}
          shy={!accepted && !isCrying}
          size={175}
          bounceTrigger={bounceCount}
          ariaLabel={
            accepted
              ? 'Teddy dancing happily'
              : isCrying
                ? 'Teddy crying dramatically'
                : 'Teddy asking shyly'
          }
        />

        <AnimatePresence mode="wait">
          {!accepted ? (
            <motion.div
              key="question-copy"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="w-full flex flex-col items-center"
            >
              <p className="font-display text-xl sm:text-2xl font-bold text-cocoa-900 mt-2">
                {birthdayConfig.questionScreen.line1}
              </p>
              <p className="mt-2 text-sm sm:text-base font-medium text-cocoa-700">
                {birthdayConfig.questionScreen.line2}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-rose-deep mt-3 soft-glow-text">
                {birthdayConfig.questionScreen.question}
              </h1>

              {/* Playful Reaction Caption */}
              <div className="min-h-[26px] mt-2">
                <AnimatePresence mode="wait">
                  {isCrying && (
                    <motion.p
                      key={`cry-${noAttempts}`}
                      initial={{ opacity: 0, scale: 0.92 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      className="text-xs sm:text-sm font-bold text-rose-deep"
                    >
                      {cryingText}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>

              {/* Safe bounded playground for NO & YES buttons */}
              <div
                ref={containerRef}
                className="relative mt-4 w-full min-h-[155px] sm:min-h-[145px] flex items-center justify-center rounded-2xl bg-blush-50/45 border border-pink-100/80 px-4 py-6"
              >
                <div className="flex items-center justify-center gap-4 sm:gap-6 flex-wrap">
                  {/* Playful dodging NO button */}
                  <motion.button
                    type="button"
                    onPointerEnter={(e) => {
                      if (e.pointerType === 'mouse') dodgeNoButton(e);
                    }}
                    onTouchStart={dodgeNoButton}
                    onClick={dodgeNoButton}
                    animate={{ x: noOffset.x, y: noOffset.y }}
                    transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                    className="btn-cream relative z-10 px-6 py-3 rounded-full font-display text-base sm:text-lg font-semibold min-w-[116px] select-none"
                    aria-label="No (playfully runs away)"
                  >
                    {birthdayConfig.questionScreen.noLabel}
                  </motion.button>

                  {/* Reliable, prominent YES button */}
                  <motion.button
                    type="button"
                    onClick={handleYesClick}
                    whileHover={{ scale: 1.07 }}
                    whileTap={{ scale: 0.95 }}
                    className="btn-pink relative z-20 px-8 py-3.5 rounded-full font-display text-base sm:text-lg font-bold min-w-[132px]"
                  >
                    {birthdayConfig.questionScreen.yesLabel}
                  </motion.button>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="yes-celebration"
              initial={{ opacity: 0, scale: 0.85, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 240, damping: 18 }}
              className="mt-4 py-5 px-2 flex flex-col items-center"
            >
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-rose-deep soft-glow-text">
                {birthdayConfig.questionScreen.yesMessage}
              </h2>
              <p className="mt-2 text-sm font-semibold text-cocoa-500">
                Opening your birthday world...
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
