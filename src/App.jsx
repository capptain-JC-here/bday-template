import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { birthdayConfig } from './config/birthday';
import { FloatingHearts } from './components/FloatingHearts';
import { Confetti } from './components/Confetti';
import { CursorSparkles } from './components/CursorSparkles';
import { MusicPlayer } from './components/MusicPlayer';
import { Navigation } from './components/Navigation';

import { PinScreen } from './screens/PinScreen';
import { QuestionScreen } from './screens/QuestionScreen';
import { WelcomeScreen } from './screens/WelcomeScreen';
import { CakeScreen } from './screens/CakeScreen';
import { MemoryScreen } from './screens/MemoryScreen';
import { LetterScreen } from './screens/LetterScreen';
import { GiftScreen } from './screens/GiftScreen';
import { FinaleScreen } from './screens/FinaleScreen';

const TOTAL_SCREENS = 8;

const screenVariants = {
  initial: (direction) => ({
    opacity: 0,
    x: direction >= 0 ? 36 : -36,
    scale: 0.97,
  }),
  animate: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: {
      duration: 0.42,
      ease: [0.22, 1, 0.36, 1],
    },
  },
  exit: (direction) => ({
    opacity: 0,
    x: direction >= 0 ? -36 : 36,
    scale: 0.97,
    transition: {
      duration: 0.28,
      ease: [0.4, 0, 1, 1],
    },
  }),
};

export function App() {
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);
  const [sessionId, setSessionId] = useState(0);
  const [droneShowActive, setDroneShowActive] = useState(false);
  const navLockRef = useRef(false);
  const musicPlayerRef = useRef(null);

  useEffect(() => {
    document.title = birthdayConfig.pageTitle;
  }, []);

  const pauseMusic = useCallback(() => {
    musicPlayerRef.current?.pause();
  }, []);

  const triggerConfetti = useCallback(() => {
    setConfettiKey((k) => k + 1);
  }, []);

  const goToStep = useCallback((nextStep, nextDir = 1) => {
    if (navLockRef.current) return;
    if (nextStep < 0 || nextStep >= TOTAL_SCREENS) return;

    navLockRef.current = true;
    setIsTransitioning(true);
    setDirection(nextDir);
    setStep(nextStep);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    window.setTimeout(() => {
      navLockRef.current = false;
      setIsTransitioning(false);
    }, 460);
  }, []);

  const goNext = useCallback(() => {
    goToStep(step + 1, 1);
  }, [goToStep, step]);

  const goBack = useCallback(() => {
    goToStep(step - 1, -1);
  }, [goToStep, step]);

  const handleReplay = useCallback(() => {
    if (navLockRef.current) return;
    navLockRef.current = true;
    setIsTransitioning(true);
    setDirection(-1);
    setDroneShowActive(false);
    setSessionId((id) => id + 1);
    setStep(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    window.setTimeout(() => {
      navLockRef.current = false;
      setIsTransitioning(false);
    }, 480);
  }, []);

  const isFinale = step === 6;

  const renderScreen = () => {
    switch (step) {
      case 0:
        return (
          <PinScreen
            key={`pin-${sessionId}`}
            onUnlock={goNext}
            onTriggerConfetti={triggerConfetti}
          />
        );
      case 1:
        return (
          <QuestionScreen
            key={`question-${sessionId}`}
            onYes={goNext}
            onTriggerConfetti={triggerConfetti}
          />
        );
      case 2:
        return (
          <WelcomeScreen
            key={`welcome-${sessionId}`}
            onContinue={goNext}
            onTriggerConfetti={triggerConfetti}
          />
        );
      case 3:
        return (
          <CakeScreen
            key={`cake-${sessionId}`}
            onContinue={goNext}
            onTriggerConfetti={triggerConfetti}
          />
        );
      case 4:
        return (
          <MemoryScreen
            key={`memory-${sessionId}`}
            onContinue={goNext}
          />
        );
      case 5:
        return (
          <LetterScreen
            key={`letter-${sessionId}`}
            onContinue={goNext}
          />
        );
      case 6:
        return (
          <FinaleScreen
            key={`finale-${sessionId}`}
            onContinue={goNext}
            onTriggerConfetti={triggerConfetti}
          />
        );
      case 7:
        return (
          <GiftScreen
            key={`gift-${sessionId}`}
            onReplay={handleReplay}
            onTriggerConfetti={triggerConfetti}
            onDroneShowChange={setDroneShowActive}
            onPauseMusic={pauseMusic}
          />
        );
      default:
        return null;
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`relative min-h-dvh w-full flex flex-col transition-colors duration-700 ${
          isFinale
            ? 'bg-gradient-to-br from-[#ffe3f2] via-[#ebdfff] to-[#ffe6d9]'
            : ''
        }`}
      >
        {/* Ambient background floating hearts, stars, pastel bokeh */}
        <FloatingHearts theme={isFinale ? 'finale' : 'pastel'} count={isFinale ? 22 : 16} />

        {/* Subtle desktop cursor / mobile touch sparkle trail */}
        <CursorSparkles />

        {/* Reusable celebration confetti overlay */}
        <Confetti burstKey={confettiKey} />

        {/* Top navigation + progress (hidden during full-screen drone show) */}
        {!droneShowActive && (
          <Navigation
            currentStep={step}
            totalSteps={TOTAL_SCREENS}
            onBack={goBack}
            isTransitioning={isTransitioning}
          />
        )}

        {/* Animated screen content */}
        <main className="relative z-10 flex-1 w-full flex flex-col items-center justify-center safe-area-pad pb-20 sm:pb-16">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={`${step}-${sessionId}`}
              custom={direction}
              variants={screenVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="w-full flex flex-col items-center justify-center"
            >
              {renderScreen()}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Persistent optional music player (paused & hidden during drone show) */}
        <MusicPlayer ref={musicPlayerRef} hidden={droneShowActive} />
      </div>
    </MotionConfig>
  );
}

export default App;
