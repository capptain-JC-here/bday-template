import { ChevronLeft, Heart } from 'lucide-react';
import { motion } from 'framer-motion';
import { birthdayConfig } from '../config/birthday';

/**
 * Subtle top navigation bar with safe Back button and 8-step heart progress dots.
 */
export function Navigation({
  currentStep,
  totalSteps,
  onBack,
  isTransitioning,
}) {
  return (
    <header className="relative z-20 w-full max-w-4xl mx-auto px-4 pt-3 sm:pt-5 flex items-center justify-between gap-3">
      {/* Back button */}
      <div className="w-20 flex justify-start">
        {currentStep > 0 ? (
          <motion.button
            type="button"
            onClick={onBack}
            disabled={isTransitioning}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.94 }}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/75 hover:bg-white/95 border border-pink-200/80 text-cocoa-700 text-sm font-semibold shadow-sm backdrop-blur-md transition disabled:opacity-50"
            aria-label="Go to previous screen"
          >
            <ChevronLeft className="w-4 h-4 text-blush-500" />
            <span>Back</span>
          </motion.button>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/55 border border-pink-200/60 text-xs font-semibold text-cocoa-500">
            <Heart className="w-3.5 h-3.5 fill-blush-400 text-blush-400" />
            {birthdayConfig.shortDate}
          </span>
        )}
      </div>

      {/* Subtle progress dots */}
      <div
        className="flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 rounded-full bg-white/60 border border-white/90 backdrop-blur-md shadow-xs"
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={totalSteps}
        aria-valuenow={currentStep + 1}
        aria-label={`Step ${currentStep + 1} of ${totalSteps}`}
      >
        {Array.from({ length: totalSteps }, (_, idx) => {
          const isCurrent = idx === currentStep;
          const isDone = idx < currentStep;
          return (
            <motion.span
              key={idx}
              className={`rounded-full transition-all duration-300 ${
                isCurrent
                  ? 'w-5 h-2 bg-gradient-to-r from-blush-400 to-blush-500 shadow-[0_0_8px_rgba(236,95,153,0.45)]'
                  : isDone
                    ? 'w-2 h-2 bg-blush-300'
                    : 'w-2 h-2 bg-pink-200/80'
              }`}
              layout
            />
          );
        })}
      </div>

      {/* Right spacer to keep dots centered (music pill sits cleanly bottom-right) */}
      <div className="w-20 flex justify-end">
        <span className="text-[11px] font-bold tracking-wide text-cocoa-500/80 bg-white/55 px-2.5 py-1 rounded-full border border-white/80">
          {currentStep + 1}/{totalSteps}
        </span>
      </div>
    </header>
  );
}
