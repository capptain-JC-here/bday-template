import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Camera } from 'lucide-react';
import { PolaroidGallery } from '../components/PolaroidGallery';
import { Teddy } from '../components/Teddy';
import { birthdayConfig } from '../config/birthday';

export function MemoryScreen({ onContinue }) {
  const [bounceCount, setBounceCount] = useState(0);

  return (
    <section className="w-full max-w-5xl mx-auto flex flex-col items-center py-4 sm:py-6 px-2">
      {/* Header + Teddy holding tiny photograph */}
      <div className="w-full max-w-2xl glass-card rounded-[2rem] px-6 py-5 sm:py-6 mb-7 flex flex-col sm:flex-row items-center justify-center gap-4 text-center sm:text-left">
        <div className="flex-shrink-0">
          <Teddy
            mood="happy"
            prop="photo"
            size={128}
            bounceTrigger={bounceCount}
            ariaLabel="Teddy smiling warmly while holding a tiny photograph"
          />
        </div>

        <div className="flex flex-col items-center sm:items-start">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blush-50 border border-blush-200 text-xs font-bold text-rose-deep mb-2">
            <Camera className="w-3.5 h-3.5" />
            Memory Corner
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-plum-700 leading-tight soft-glow-text">
            {birthdayConfig.memoryScreen.heading}
          </h1>
          <p className="mt-1.5 text-sm font-semibold text-cocoa-700">
            {birthdayConfig.memoryScreen.subheading}
          </p>
        </div>
      </div>

      {/* Soft pastel scrapbook mat framing the Polaroid Grid */}
      <div
        className="relative w-full max-w-5xl rounded-[2.2rem] px-5 py-8 sm:px-9 sm:py-10 border-2 border-white/85 shadow-[0_22px_52px_-22px_rgba(195,108,148,0.28)]"
        style={{
          backgroundColor: 'rgba(255, 248, 251, 0.72)',
          backgroundImage:
            'radial-gradient(rgba(244, 168, 200, 0.28) 1.5px, transparent 1.5px)',
          backgroundSize: '20px 20px',
          backdropFilter: 'blur(10px)',
        }}
      >
        <span className="hidden sm:block absolute top-4 left-5 text-xl opacity-80 select-none pointer-events-none" aria-hidden="true">🎀</span>
        <span className="hidden sm:block absolute top-4 right-5 text-xl opacity-80 select-none pointer-events-none" aria-hidden="true">🌸</span>
        <span className="hidden sm:block absolute bottom-4 left-5 text-lg opacity-75 select-none pointer-events-none" aria-hidden="true">✨</span>
        <span className="hidden sm:block absolute bottom-4 right-5 text-lg opacity-75 select-none pointer-events-none" aria-hidden="true">💗</span>

        <PolaroidGallery memories={birthdayConfig.memoryScreen.memories} />
      </div>

      {/* Continue Button */}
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
        <span>{birthdayConfig.memoryScreen.ctaLabel}</span>
        <ArrowRight className="w-5 h-5" />
      </motion.button>
    </section>
  );
}
