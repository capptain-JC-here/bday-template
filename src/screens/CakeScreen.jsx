import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, RotateCcw, Wind } from 'lucide-react';
import { BirthdayCake } from '../components/BirthdayCake';
import { Teddy } from '../components/Teddy';
import { birthdayConfig } from '../config/birthday';

export function CakeScreen({ onContinue, onTriggerConfetti }) {
  const count = birthdayConfig.cakeScreen.candleCount;
  const [candlesLit, setCandlesLit] = useState(() => Array(count).fill(true));
  const [isBlowing, setIsBlowing] = useState(false);
  const [bounceCount, setBounceCount] = useState(0);
  const celebratedRef = useRef(false);
  const timersRef = useRef([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn, delay) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, delay);
    timersRef.current.push(id);
    return id;
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const litCount = candlesLit.filter(Boolean).length;
  const allOut = litCount === 0;

  const celebrateIfDone = (nextLitArray) => {
    if (!celebratedRef.current && nextLitArray.every((lit) => !lit)) {
      celebratedRef.current = true;
      setIsBlowing(false);
      onTriggerConfetti?.();
    }
  };

  const extinguishOne = (index) => {
    if (!candlesLit[index]) return;
    setIsBlowing(true);
    setBounceCount((c) => c + 1);
    const next = candlesLit.map((lit, i) => (i === index ? false : lit));
    setCandlesLit(next);
    celebrateIfDone(next);

    schedule(() => {
      setIsBlowing(false);
    }, 650);
  };

  const blowAllCandles = () => {
    if (allOut) return;
    clearTimers();
    setIsBlowing(true);
    setBounceCount((c) => c + 1);

    // Stagger extinguishing smoothly left-to-right like a real wish breath!
    let delayIndex = 0;
    candlesLit.forEach((lit, idx) => {
      if (!lit) return;
      const staggerMs = delayIndex * 180;
      delayIndex += 1;
      schedule(() => {
        setCandlesLit((prev) => {
          const next = prev.map((v, i) => (i === idx ? false : v));
          celebrateIfDone(next);
          return next;
        });
      }, staggerMs);
    });

    schedule(() => {
      setIsBlowing(false);
    }, Math.max(delayIndex, 1) * 180 + 350);
  };

  const relightCandles = () => {
    clearTimers();
    celebratedRef.current = false;
    setCandlesLit(Array(count).fill(true));
    setIsBlowing(false);
  };

  const teddyMood = allOut ? 'excited' : isBlowing ? 'blowing' : 'excited';

  return (
    <section className="w-full max-w-3xl mx-auto flex flex-col items-center justify-center py-4 sm:py-6 px-2">
      <div
        className={`w-full rounded-[2.2rem] px-5 py-7 sm:px-9 sm:py-9 flex flex-col items-center text-center relative overflow-hidden transition-all duration-700 border-[1.5px] border-white/90 ${
          allOut
            ? 'glass-card'
            : 'bg-gradient-to-b from-[#fff2f6]/88 via-[#f7ebff]/82 to-[#ffeedd]/84 backdrop-blur-xl shadow-[0_24px_60px_-20px_rgba(200,104,148,0.32)]'
        }`}
      >
        {/* Heading */}
        <h1 className="font-display text-2xl sm:text-4xl font-bold text-plum-700 leading-tight soft-glow-text">
          {birthdayConfig.cakeScreen.heading}
        </h1>
        <p className="mt-2 text-sm sm:text-base font-semibold text-cocoa-700">
          {allOut
            ? 'Make sure to keep your wish a little secret ✨'
            : birthdayConfig.cakeScreen.instruction}
        </p>

        {/* Subtle dim overlay while candles remain, softly shifts when extinguished */}
        <div className="mt-4 flex items-center gap-2 text-xs font-bold px-3.5 py-1 rounded-full bg-white/75 border border-pink-100 text-cocoa-600">
          {allOut ? (
            <span>All candles out! 🎉</span>
          ) : (
            <span>
              Tap each candle or use the button • {litCount} {litCount === 1 ? 'flame' : 'flames'} left
            </span>
          )}
        </div>

        {/* Side-by-side Teddy + Birthday Cake aligned cleanly on baseline */}
        <div className="mt-5 w-full flex flex-col md:flex-row items-center md:items-end justify-center gap-3 md:gap-8">
          <div className="order-2 md:order-1 flex-shrink-0 md:pb-2">
            <Teddy
              mood={teddyMood}
              clapping={allOut}
              size={168}
              bounceTrigger={bounceCount}
              ariaLabel={
                allOut
                  ? 'Teddy clapping and jumping happily'
                  : isBlowing
                    ? 'Teddy puffing cheeks to blow out the candles'
                    : 'Teddy excited beside the birthday cake'
              }
            />
          </div>

          <div className="order-1 md:order-2 flex-1 w-full max-w-[330px]">
            <BirthdayCake
              candlesLit={candlesLit}
              onExtinguishCandle={extinguishOne}
              isBlowing={isBlowing}
            />
          </div>
        </div>

        {/* Actions / Wish Granted Celebration */}
        <div className="mt-5 min-h-[112px] flex flex-col items-center justify-center gap-3 w-full">
          <AnimatePresence mode="wait">
            {!allOut ? (
              <motion.div
                key="blow-controls"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="flex flex-col items-center gap-2"
              >
                <motion.button
                  type="button"
                  onClick={blowAllCandles}
                  disabled={isBlowing}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.96 }}
                  className="btn-pink inline-flex items-center gap-2 px-7 py-3.5 rounded-full font-display text-base sm:text-lg font-bold disabled:opacity-75"
                >
                  <Wind className="w-5 h-5" />
                  <span>{birthdayConfig.cakeScreen.blowButtonLabel}</span>
                </motion.button>
                <span className="text-xs font-medium text-cocoa-500">
                  No microphone needed — just tap!
                </span>
              </motion.div>
            ) : (
              <motion.div
                key="wish-granted"
                initial={{ opacity: 0, scale: 0.9, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 220, damping: 18 }}
                className="flex flex-col items-center gap-4"
              >
                <p className="font-display text-xl sm:text-2xl font-bold text-rose-deep soft-glow-text max-w-md">
                  {birthdayConfig.cakeScreen.wishGrantedMessage}
                </p>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  <motion.button
                    type="button"
                    onClick={() => {
                      clearTimers();
                      setBounceCount((c) => c + 1);
                      onContinue?.();
                    }}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.96 }}
                    className="btn-pink inline-flex items-center gap-2 px-8 py-3.5 rounded-full font-display text-base sm:text-lg font-bold"
                  >
                    <span>{birthdayConfig.cakeScreen.ctaLabel}</span>
                    <ArrowRight className="w-5 h-5" />
                  </motion.button>

                  <button
                    type="button"
                    onClick={relightCandles}
                    className="btn-cream inline-flex items-center gap-1.5 px-4 py-3 rounded-full text-sm font-bold"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Relight
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
