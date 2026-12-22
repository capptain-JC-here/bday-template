import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Heart, Sparkles } from 'lucide-react';

/**
 * Realistic animated sealed envelope:
 * 1) Clicking pops the heart seal and flips the top flap open in 3D perspective.
 * 2) The creamy folded letter peeks & slides upward from the envelope pocket.
 * 3) Unfolds comfortably into a lined handwritten letter with calm typewriter reveal
 *    and an instant "Read full letter" control so nothing ever feels rushed.
 */
export function Envelope({
  letterText,
  isOpen,
  onOpen,
  onRevealComplete,
  openPrompt = 'Tap the heart seal to open your letter',
}) {
  const reduceMotion = useReducedMotion();
  const [stage, setStage] = useState(isOpen ? 'letter' : 'closed'); // closed | opening | letter
  const [typedCount, setTypedCount] = useState(0);
  const [showFull, setShowFull] = useState(false);
  const stageTimerRef = useRef(null);

  const totalLength = letterText.length;
  const displayedText =
    showFull || reduceMotion ? letterText : letterText.slice(0, typedCount);
  const isFinished = showFull || reduceMotion || typedCount >= totalLength;

  useEffect(() => {
    return () => {
      if (stageTimerRef.current !== null) {
        window.clearTimeout(stageTimerRef.current);
      }
    };
  }, []);

  const handleOpenEnvelope = () => {
    if (stage !== 'closed') return;
    onOpen?.();

    if (reduceMotion) {
      setStage('letter');
      return;
    }

    setStage('opening');
    stageTimerRef.current = window.setTimeout(() => {
      setStage('letter');
    }, 920);
  };

  // Smooth typewriter pacing tuned so the full letter finishes in ~25-30 seconds
  useEffect(() => {
    if (stage !== 'letter' || reduceMotion || showFull) {
      return undefined;
    }

    const msPerChar = Math.max(20, Math.min(55, Math.round(27000 / Math.max(1, totalLength))));
    let intervalId;
    const startDelay = window.setTimeout(() => {
      intervalId = window.setInterval(() => {
        setTypedCount((prev) => {
          const next = Math.min(prev + 1, totalLength);
          if (next >= totalLength) {
            window.clearInterval(intervalId);
            onRevealComplete?.();
          }
          return next;
        });
      }, msPerChar);
    }, 320);

    return () => {
      window.clearTimeout(startDelay);
      if (intervalId) window.clearInterval(intervalId);
    };
  }, [stage, reduceMotion, showFull, totalLength, onRevealComplete]);

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col items-center">
      <AnimatePresence mode="wait">
        {stage !== 'letter' ? (
          <motion.div
            key="envelope-stage"
            initial={{ opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92, y: -14 }}
            transition={{ type: 'spring', stiffness: 210, damping: 20 }}
            className="flex flex-col items-center w-full"
          >
            <button
              type="button"
              onClick={handleOpenEnvelope}
              disabled={stage === 'opening'}
              className="group relative w-full max-w-[330px] aspect-[1.45/1] focus:outline-none focus-visible:ring-4 focus-visible:ring-blush-300 rounded-2xl cursor-pointer disabled:cursor-default"
              style={{ perspective: 950 }}
              aria-label="Open birthday letter envelope"
            >
              {/* Inner envelope backing */}
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-b from-[#f9cce0] to-[#ffdde9] border-2 border-white shadow-[0_22px_45px_-16px_rgba(210,104,148,0.45)]" />

              {/* Inner letter peeking & sliding upward during opening stage */}
              <motion.div
                className="absolute left-[7%] right-[7%] top-[10%] bottom-[8%] rounded-xl paper-texture border border-pink-200/80 shadow-md flex flex-col items-center justify-start pt-4 px-4"
                animate={
                  stage === 'opening'
                    ? { y: -74, scale: 1.03 }
                    : { y: 0, scale: 1 }
                }
                transition={{ duration: 0.58, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
              >
                <span className="font-hand text-xl text-rose-deep">Dear you... 💗</span>
                <div className="mt-2 w-4/5 h-1.5 rounded-full bg-pink-200/60" />
                <div className="mt-1.5 w-3/5 h-1.5 rounded-full bg-pink-200/50" />
              </motion.div>

              {/* Front envelope pocket folds */}
              <svg
                viewBox="0 0 320 220"
                className="relative z-10 w-full h-full block rounded-2xl overflow-hidden pointer-events-none"
                aria-hidden="true"
              >
                <polygon points="0,0 156,116 0,220" fill="#ffe6f0" opacity="0.96" />
                <polygon points="320,0 164,116 320,220" fill="#ffe6f0" opacity="0.96" />
                <polygon
                  points="0,220 160,106 320,220"
                  fill="#ffd8e8"
                  stroke="#f6b5cf"
                  strokeWidth="1.5"
                />
              </svg>

              {/* 3D Flipping Top Flap */}
              <motion.div
                className="absolute inset-x-0 top-0 h-[60%] origin-top pointer-events-none"
                style={{ transformStyle: 'preserve-3d', zIndex: stage === 'opening' ? 0 : 20 }}
                animate={stage === 'opening' ? { rotateX: 180 } : { rotateX: 0 }}
                transition={{ duration: 0.45, ease: [0.4, 0, 0.2, 1] }}
              >
                <svg viewBox="0 0 320 132" className="w-full h-full block overflow-visible">
                  <defs>
                    <linearGradient id="env-flap-3d" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#fff7fa" />
                      <stop offset="100%" stopColor="#ffcee2" />
                    </linearGradient>
                  </defs>
                  <polygon
                    points="0,0 160,126 320,0"
                    fill="url(#env-flap-3d)"
                    stroke="#f6b5cf"
                    strokeWidth="1.5"
                  />
                </svg>
              </motion.div>

              {/* Pulsing Heart Wax Seal (pops away gently on click) */}
              <AnimatePresence>
                {stage === 'closed' && (
                  <motion.div
                    key="wax-seal"
                    initial={{ scale: 0.9, opacity: 1 }}
                    exit={{ scale: 1.5, opacity: 0, transition: { duration: 0.22 } }}
                    className="absolute z-30 top-[53%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-14 h-14 rounded-full bg-gradient-to-br from-blush-400 to-blush-500 border-2 border-white shadow-[0_8px_20px_-4px_rgba(236,95,153,0.65)] flex items-center justify-center"
                    animate={reduceMotion ? undefined : { scale: [1, 1.09, 1] }}
                    transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                  >
                    <Heart className="w-7 h-7 fill-white text-white" />
                  </motion.div>
                )}
              </AnimatePresence>
            </button>

            <p className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-cocoa-700 bg-white/75 px-4 py-1.5 rounded-full border border-pink-100 shadow-xs">
              <Sparkles className="w-4 h-4 text-blush-400" />
              {stage === 'opening' ? 'Opening your letter...' : openPrompt}
            </p>
          </motion.div>
        ) : (
          <motion.div
            key="opened-letter"
            initial={{ opacity: 0, y: 36, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 175, damping: 20 }}
            className="relative w-full"
          >
            {/* Subtle open envelope backing lip behind unfolded letter */}
            <div className="relative mx-auto w-[92%] h-7 -mb-3 rounded-t-2xl bg-gradient-to-b from-blush-200 to-blush-100 border-t-2 border-x-2 border-white/80 opacity-85" />

            {/* Unfolded Paper Letter — grows naturally so nothing is cut off */}
            <article className="relative paper-texture rounded-2xl border-2 border-white shadow-[0_24px_55px_-20px_rgba(190,94,134,0.42)] px-5 py-6 sm:px-9 sm:py-8 text-left">
              {/* Top heart flourish + Skip button */}
              <div className="flex items-center justify-between gap-2 mb-4 border-b border-pink-200/60 pb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-rose-deep">
                  <Heart className="w-3.5 h-3.5 fill-rose-deep text-rose-deep" />
                  Special Delivery
                </span>
                {!isFinished && (
                  <button
                    type="button"
                    onClick={() => setShowFull(true)}
                    className="text-xs font-bold text-rose-deep hover:text-plum-700 bg-white/95 px-3.5 py-1.5 rounded-full border border-pink-200 shadow-2xs transition flex-shrink-0"
                    aria-label="Skip typewriter animation and show the full letter"
                  >
                    Skip
                  </button>
                )}
              </div>

              <div className="min-h-[220px] sm:min-h-[260px] whitespace-pre-wrap break-words font-hand text-[22px] sm:text-[26px] leading-[1.52] tracking-[0.01em] text-cocoa-900">
                {displayedText}
                {!isFinished && !reduceMotion && (
                  <motion.span
                    className="inline-block w-[2px] h-5 sm:h-6 bg-blush-400 ml-0.5 align-middle"
                    animate={{ opacity: [1, 0, 1] }}
                    transition={{ duration: 0.75, repeat: Infinity }}
                  />
                )}
              </div>

              {/* Subtle wax stamp footer */}
              <div className="mt-5 flex justify-end">
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-blush-100/90 border border-blush-200 text-xs font-semibold text-rose-deep">
                  sealed with love 💗
                </span>
              </div>
            </article>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
