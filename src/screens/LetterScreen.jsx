import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Mail } from 'lucide-react';
import { Envelope } from '../components/Envelope';
import { Teddy } from '../components/Teddy';
import { birthdayConfig } from '../config/birthday';

export function LetterScreen({ onContinue }) {
  const [isOpen, setIsOpen] = useState(false);
  const [bounceCount, setBounceCount] = useState(0);

  const handleOpen = () => {
    setIsOpen(true);
    setBounceCount((c) => c + 1);
  };

  return (
    <section className="w-full max-w-3xl mx-auto flex flex-col items-center py-4 sm:py-6 px-2">
      <div className="w-full glass-card rounded-[2.2rem] px-5 py-7 sm:px-9 sm:py-9 flex flex-col items-center text-center">
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-blush-50 border border-blush-200 text-xs font-bold text-rose-deep">
          <Mail className="w-3.5 h-3.5" />
          From the heart
        </span>

        <h1 className="mt-2 font-display text-2xl sm:text-4xl font-bold text-plum-700 soft-glow-text">
          {birthdayConfig.letterScreen.heading}
        </h1>

        {/* Teddy holds the envelope before opening, then watches emotionally */}
        <div className="my-3">
          <Teddy
            mood={isOpen ? 'emotional' : 'idle'}
            prop={isOpen ? null : 'envelope'}
            size={isOpen ? 128 : 158}
            bounceTrigger={bounceCount}
            ariaLabel={
              isOpen
                ? 'Teddy watching emotionally with shiny soft eyes'
                : 'Teddy holding your sealed birthday envelope'
            }
          />
        </div>

        {/* Animated Envelope & Unfolding Typewriter Letter */}
        <div className="w-full mt-1">
          <Envelope
            letterText={birthdayConfig.letterScreen.body}
            isOpen={isOpen}
            onOpen={handleOpen}
            openPrompt={birthdayConfig.letterScreen.openPrompt}
          />
        </div>

        {/* Continue button visible clearly once envelope is opened */}
        {isOpen && (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            onClick={() => {
              setBounceCount((c) => c + 1);
              onContinue?.();
            }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.96 }}
            className="mt-7 btn-pink inline-flex items-center gap-2 px-8 py-3.5 rounded-full font-display text-base sm:text-lg font-bold"
          >
            <span>{birthdayConfig.letterScreen.ctaLabel}</span>
            <ArrowRight className="w-5 h-5" />
          </motion.button>
        )}
      </div>
    </section>
  );
}
