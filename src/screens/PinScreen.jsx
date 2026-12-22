import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Delete, Heart, Lock, Unlock } from 'lucide-react';
import { Teddy } from '../components/Teddy';
import { birthdayConfig } from '../config/birthday';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'heart', '0', 'back'];

export function PinScreen({ onUnlock, onTriggerConfetti }) {
  const reduceMotion = useReducedMotion();
  const [digits, setDigits] = useState([]);
  const [status, setStatus] = useState('idle'); // idle | error | unlocked
  const [shakeCount, setShakeCount] = useState(0);
  const [bounceCount, setBounceCount] = useState(0);
  const [showHint, setShowHint] = useState(false);

  const pinLength = birthdayConfig.pin.length;
  const timersRef = useRef([]);

  const schedule = (fn, delay) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, delay);
    timersRef.current.push(id);
    return id;
  };

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const submitPin = (entered) => {
    const code = entered.join('');
    if (code === birthdayConfig.pin) {
      setStatus('unlocked');
      onTriggerConfetti?.();
      schedule(() => {
        onUnlock?.();
      }, 1150);
    } else {
      setStatus('error');
      setShakeCount((c) => c + 1);
      schedule(() => {
        setDigits([]);
        setStatus((curr) => (curr === 'error' ? 'idle' : curr));
      }, 1100);
    }
  };

  const handleDigit = (num) => {
    if (status === 'unlocked' || status === 'error') return;
    if (digits.length >= pinLength) return;

    setBounceCount((c) => c + 1);
    const next = [...digits, num];
    setDigits(next);

    if (next.length === pinLength) {
      schedule(() => submitPin(next), 180);
    }
  };

  const handleBackspace = () => {
    if (status === 'unlocked' || digits.length === 0) return;
    setBounceCount((c) => c + 1);
    setDigits((prev) => prev.slice(0, -1));
    if (status === 'error') setStatus('idle');
  };

  // Support physical keyboard input on desktop
  useEffect(() => {
    const onKeyDown = (e) => {
      if (status === 'unlocked') return;
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const teddyMood =
    status === 'unlocked' ? 'excited' : status === 'error' ? 'confused' : digits.length > 0 ? 'curious' : 'idle';

  return (
    <section className="w-full max-w-md mx-auto flex flex-col items-center justify-center py-4 sm:py-6 px-2">
      <motion.div
        className="w-full glass-card rounded-[2rem] p-6 sm:p-8 flex flex-col items-center text-center relative overflow-hidden"
        animate={
          shakeCount > 0 && status === 'error' && !reduceMotion
            ? { x: [0, -12, 12, -9, 9, -4, 4, 0] }
            : { x: 0 }
        }
        transition={{ duration: 0.45 }}
      >
        {/* Top lock badge */}
        <motion.div
          className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold tracking-wide mb-2 border ${
            status === 'unlocked'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-600'
              : 'bg-blush-50 border-blush-200 text-rose-deep'
          }`}
          layout
        >
          {status === 'unlocked' ? (
            <>
              <Unlock className="w-3.5 h-3.5" />
              Unlocked!
            </>
          ) : (
            <>
              <Lock className="w-3.5 h-3.5" />
              Secret Gift Lock
            </>
          )}
        </motion.div>

        {/* Teddy Mascot */}
        <Teddy
          mood={teddyMood}
          size={146}
          bounceTrigger={bounceCount}
          ariaLabel="Teddy guarding your birthday surprise"
        />

        {/* Headings */}
        <h1 className="font-display text-2xl sm:text-[28px] font-bold text-plum-700 leading-tight mt-1 soft-glow-text">
          {birthdayConfig.pinScreen.heading}
        </h1>
        <p className="mt-1.5 text-sm sm:text-base font-semibold text-cocoa-700">
          {birthdayConfig.pinScreen.subheading}
        </p>

        {/* Four animated PIN indicators */}
        <div
          className="mt-5 flex items-center justify-center gap-3.5"
          aria-label={`Entered ${digits.length} of ${pinLength} digits`}
        >
          {Array.from({ length: pinLength }, (_, i) => {
            const filled = i < digits.length;
            return (
              <motion.div
                key={i}
                className={`w-12 h-12 rounded-2xl border-2 flex items-center justify-center transition-colors ${
                  status === 'unlocked'
                    ? 'bg-blush-100 border-blush-400 shadow-[0_0_16px_rgba(244,114,168,0.45)]'
                    : status === 'error'
                      ? 'bg-rose-50 border-rose-300'
                      : filled
                        ? 'bg-blush-50 border-blush-400 shadow-sm'
                        : 'bg-white/75 border-pink-200/90'
                }`}
                animate={
                  filled && !reduceMotion ? { scale: [1, 1.18, 1] } : { scale: 1 }
                }
                transition={{ duration: 0.24 }}
              >
                <AnimatePresence mode="wait">
                  {filled ? (
                    <motion.span
                      key={`filled-${i}-${status}`}
                      initial={{ scale: 0, rotate: -20 }}
                      animate={{ scale: 1, rotate: 0 }}
                      exit={{ scale: 0 }}
                      transition={{ type: 'spring', stiffness: 360, damping: 18 }}
                    >
                      <Heart
                        className={`w-5 h-5 ${
                          status === 'error'
                            ? 'fill-rose-400 text-rose-400'
                            : 'fill-blush-500 text-blush-500'
                        }`}
                      />
                    </motion.span>
                  ) : (
                    <motion.span
                      key={`dot-${i}`}
                      className="w-2.5 h-2.5 rounded-full bg-pink-200"
                    />
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>

        {/* Status Feedback Line */}
        <div className="min-h-[28px] mt-3 flex items-center justify-center">
          <AnimatePresence mode="wait">
            {status === 'error' && (
              <motion.p
                key="pin-err"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="text-sm font-bold text-rose-500"
                role="alert"
              >
                {birthdayConfig.pinScreen.wrongPinMessage}
              </motion.p>
            )}
            {status === 'unlocked' && (
              <motion.p
                key="pin-ok"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-sm font-bold text-rose-deep"
              >
                {birthdayConfig.pinScreen.successMessage}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        {/* Cute Numeric Keypad */}
        <div className="mt-2 grid grid-cols-3 gap-2.5 sm:gap-3 w-full max-w-[260px]">
          {KEYS.map((key) => {
            if (key === 'heart') {
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setShowHint((h) => !h)}
                  className="h-14 rounded-2xl bg-blush-50/90 hover:bg-blush-100 border border-pink-200/80 flex items-center justify-center text-blush-400 transition active:scale-95"
                  aria-label="Toggle PIN hint"
                  title="Tap for a tiny hint"
                >
                  <Heart className="w-5 h-5 fill-blush-300 text-blush-400" />
                </button>
              );
            }
            if (key === 'back') {
              return (
                <button
                  key={key}
                  type="button"
                  onClick={handleBackspace}
                  disabled={status === 'unlocked' || digits.length === 0}
                  className="h-14 rounded-2xl bg-white/85 hover:bg-blush-50 border border-pink-200/80 flex items-center justify-center text-cocoa-700 transition active:scale-95 disabled:opacity-45"
                  aria-label="Backspace"
                >
                  <Delete className="w-5 h-5" />
                </button>
              );
            }
            return (
              <motion.button
                key={key}
                type="button"
                whileTap={{ scale: 0.91 }}
                onClick={() => handleDigit(key)}
                disabled={status === 'unlocked'}
                className="h-14 rounded-2xl bg-white/92 hover:bg-blush-50 border border-pink-200/80 shadow-[0_6px_14px_-8px_rgba(200,96,140,0.4)] font-display text-xl font-semibold text-cocoa-900 transition active:bg-blush-100 disabled:opacity-55"
                aria-label={`Digit ${key}`}
              >
                {key}
              </motion.button>
            );
          })}
        </div>

        {/* Gentle optional hint */}
        <button
          type="button"
          onClick={() => setShowHint((h) => !h)}
          className="mt-4 text-xs font-semibold text-cocoa-500 hover:text-blush-500 transition"
        >
          {showHint ? birthdayConfig.pinScreen.hint : 'Need a tiny hint? Tap the heart ♡'}
        </button>
      </motion.div>
    </section>
  );
}
