import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Sparkles } from 'lucide-react';

/**
 * Interactive pink gift box with golden satin ribbon, animated bow,
 * glowing light burst on open, and customizable surprise reveal card.
 */
export function GiftBox({
  isOpen,
  onOpen,
  gift,
  tapPrompt = 'Tap the gift box to unwrap it ✨',
}) {
  const reduceMotion = useReducedMotion();

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center">
      {/* Gift Stage */}
      <div className="relative flex items-center justify-center w-64 h-60 sm:w-72 sm:h-64">
        {/* Warm golden light beam emerging once opened */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              key="gift-glow"
              initial={{ opacity: 0, scale: 0.4 }}
              animate={{ opacity: 1, scale: 1.25 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
              className="absolute -top-6 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full pointer-events-none blur-2xl"
              style={{
                background:
                  'radial-gradient(circle, rgba(255,232,148,0.9) 0%, rgba(255,190,220,0.45) 55%, rgba(255,255,255,0) 80%)',
              }}
              aria-hidden="true"
            />
          )}
        </AnimatePresence>

        {/* Interactive Gift Box Button */}
        <motion.button
          type="button"
          onClick={() => !isOpen && onOpen?.()}
          disabled={isOpen}
          whileHover={!isOpen && !reduceMotion ? { scale: 1.05, y: -4 } : undefined}
          whileTap={!isOpen ? { scale: 0.96 } : undefined}
          animate={
            !isOpen && !reduceMotion
              ? { rotate: [0, -2, 2, -2, 2, 0] }
              : { rotate: 0 }
          }
          transition={
            !isOpen
              ? { duration: 1.6, repeat: Infinity, repeatDelay: 1.4, ease: 'easeInOut' }
              : { duration: 0.3 }
          }
          className={`relative z-10 w-52 h-52 sm:w-56 sm:h-56 focus:outline-none focus-visible:ring-4 focus-visible:ring-blush-300 rounded-2xl ${
            isOpen ? 'cursor-default' : 'cursor-pointer'
          }`}
          aria-label={isOpen ? 'Gift box is open' : 'Tap to open your birthday gift'}
        >
          <svg
            viewBox="0 0 240 240"
            className="w-full h-full overflow-visible drop-shadow-[0_18px_28px_rgba(186,86,128,0.28)]"
          >
            <defs>
              <linearGradient id="gift-box-front" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffa2c7" />
                <stop offset="100%" stopColor="#ee6ea2" />
              </linearGradient>
              <linearGradient id="gift-lid-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffbad5" />
                <stop offset="100%" stopColor="#f47dae" />
              </linearGradient>
              <linearGradient id="gift-gold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ffe89c" />
                <stop offset="50%" stopColor="#f6c453" />
                <stop offset="100%" stopColor="#d99a2e" />
              </linearGradient>
            </defs>

            {/* Ground shadow */}
            <ellipse cx="120" cy="216" rx="84" ry="12" fill="#d99ab2" opacity="0.3" />

            {/* Light burst rays shooting up behind the box */}
            {isOpen && (
              <motion.g
                initial={{ opacity: 0, scaleY: 0 }}
                animate={{ opacity: 0.72, scaleY: 1 }}
                transition={{ duration: 0.55 }}
                style={{ originX: '120px', originY: '120px' }}
              >
                <polygon points="120,122 52,10 88,10" fill="#fff2b2" />
                <polygon points="120,122 104,0 136,0" fill="#fff6cc" />
                <polygon points="120,122 152,10 188,10" fill="#ffe6f0" />
              </motion.g>
            )}

            {/* Box base */}
            <rect x="44" y="108" width="152" height="106" rx="16" fill="url(#gift-box-front)" stroke="#ffffff" strokeWidth="2.5" />

            {/* Vertical golden ribbon on box base */}
            <motion.rect
              x="104"
              y="108"
              width="32"
              height="106"
              fill="url(#gift-gold)"
              animate={isOpen ? { opacity: 0.55, scaleX: 1.15 } : { opacity: 1, scaleX: 1 }}
              style={{ originX: '120px', originY: '160px' }}
              transition={{ duration: 0.45 }}
            />

            {/* Subtle horizontal shine */}
            <rect x="52" y="122" width="16" height="72" rx="8" fill="#ffffff" opacity="0.18" />

            {/* Lid + Bow Group (springs up and away when opened!) */}
            <motion.g
              style={{ originX: '120px', originY: '104px' }}
              animate={
                isOpen
                  ? { y: -62, x: 46, rotate: 28, opacity: 0.92 }
                  : { y: 0, x: 0, rotate: 0, opacity: 1 }
              }
              transition={{ type: 'spring', stiffness: 170, damping: 14 }}
            >
              {/* Lid rectangle */}
              <rect x="34" y="84" width="172" height="36" rx="11" fill="url(#gift-lid-grad)" stroke="#ffffff" strokeWidth="2.5" />
              {/* Ribbon across lid */}
              <rect x="104" y="84" width="32" height="36" fill="url(#gift-gold)" />

              {/* Animated Bow */}
              <motion.g
                style={{ originX: '120px', originY: '82px' }}
                animate={
                  isOpen
                    ? { y: -26, rotate: -22, scale: 0.9, opacity: 0.7 }
                    : !reduceMotion
                      ? { scale: [1, 1.06, 1] }
                      : { scale: 1 }
                }
                transition={
                  isOpen
                    ? { duration: 0.5 }
                    : { duration: 2, repeat: Infinity, ease: 'easeInOut' }
                }
              >
                {/* Left bow loop */}
                <path
                  d="M118 82 C92 42 54 58 76 80 C90 90 108 86 118 82 Z"
                  fill="url(#gift-gold)"
                  stroke="#fff5d2"
                  strokeWidth="2"
                />
                {/* Right bow loop */}
                <path
                  d="M122 82 C148 42 186 58 164 80 C150 90 132 86 122 82 Z"
                  fill="url(#gift-gold)"
                  stroke="#fff5d2"
                  strokeWidth="2"
                />
                {/* Bow knot */}
                <circle cx="120" cy="82" r="11" fill="#f7c85c" stroke="#fff7d8" strokeWidth="2.5" />
              </motion.g>
            </motion.g>
          </svg>
        </motion.button>
      </div>

      {!isOpen ? (
        <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-cocoa-700 bg-white/75 px-4 py-1.5 rounded-full border border-pink-100 shadow-xs">
          <Sparkles className="w-4 h-4 text-gold-500" />
          {tapPrompt}
        </p>
      ) : null}

      {/* Surprise Reveal Card */}
      <AnimatePresence>
        {isOpen && gift && (
          <motion.div
            key="gift-reveal-card"
            initial={{ opacity: 0, y: 26, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 190, damping: 18, delay: 0.25 }}
            className="mt-3 w-full glass-card rounded-3xl p-5 sm:p-6 text-center"
          >
            {gift.image && (
              <div className="mb-4 rounded-2xl overflow-hidden border border-pink-100 bg-blush-50 shadow-xs">
                <img
                  src={gift.image}
                  alt={gift.imageAlt || gift.title}
                  className="w-full h-44 sm:h-48 object-cover"
                />
              </div>
            )}

            <h3 className="font-display text-xl sm:text-2xl font-bold text-cocoa-900">
              {gift.title}
            </h3>
            <p className="mt-2 text-sm sm:text-base text-cocoa-700 leading-relaxed">
              {gift.message}
            </p>

            {gift.vouchers?.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                {gift.vouchers.map((voucher) => (
                  <span
                    key={voucher}
                    className="px-3 py-1.5 rounded-full bg-gradient-to-r from-blush-50 to-lavender-100 border border-pink-200/80 text-xs sm:text-sm font-bold text-cocoa-700 shadow-2xs"
                  >
                    {voucher}
                  </span>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
