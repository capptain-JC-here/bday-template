import { useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Gift } from 'lucide-react';
import { GiftBox } from '../components/GiftBox';
import { DroneShow } from '../components/DroneShow';
import { Teddy } from '../components/Teddy';
import { DroneFireworkAudio } from '../utils/droneAudio';
import { birthdayConfig } from '../config/birthday';

export function GiftScreen({
  onReplay,
  onTriggerConfetti,
  onDroneShowChange,
  onPauseMusic,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [showDrone, setShowDrone] = useState(false);
  const [bounceCount, setBounceCount] = useState(0);

  const launchTimerRef = useRef(null);
  const droneAudioRef = useRef(null);

  useEffect(() => {
    return () => {
      if (launchTimerRef.current !== null) {
        window.clearTimeout(launchTimerRef.current);
        launchTimerRef.current = null;
      }
      if (droneAudioRef.current) {
        droneAudioRef.current.dispose();
        droneAudioRef.current = null;
      }
      onDroneShowChange?.(false);
    };
  }, [onDroneShowChange]);

  const handleOpenGift = () => {
    if (isOpen) return;

    // 1. Unlock firecracker Web Audio synchronously inside the user's tap
    const audio = new DroneFireworkAudio();
    audio.unlock();
    droneAudioRef.current = audio;

    // 2. Pause background music while the drone show plays
    onPauseMusic?.();

    // 3. Play the gift box opening animation, then reveal full-screen drone show
    setIsOpen(true);
    setBounceCount((c) => c + 1);
    onTriggerConfetti?.();

    launchTimerRef.current = window.setTimeout(() => {
      launchTimerRef.current = null;
      setShowDrone(true);
      onDroneShowChange?.(true);
    }, 850);
  };

  const handleReplayAll = () => {
    if (launchTimerRef.current !== null) {
      window.clearTimeout(launchTimerRef.current);
      launchTimerRef.current = null;
    }
    if (droneAudioRef.current) {
      droneAudioRef.current.dispose();
      droneAudioRef.current = null;
    }
    setShowDrone(false);
    onDroneShowChange?.(false);
    onReplay?.();
  };

  return (
    <>
      <section className="w-full max-w-3xl mx-auto flex flex-col items-center py-4 sm:py-6 px-2">
        <div className="w-full glass-card rounded-[2.2rem] px-5 py-7 sm:px-9 sm:py-9 flex flex-col items-center text-center relative overflow-hidden">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-50 border border-amber-200/80 text-xs font-bold text-amber-600">
            <Gift className="w-3.5 h-3.5" />
            Special Surprise
          </span>

          <h1 className="mt-2 font-display text-2xl sm:text-4xl font-bold text-plum-700 soft-glow-text">
            {birthdayConfig.giftScreen.heading}
          </h1>

          {/* Teddy reacts with excited shake before opening, amazed after */}
          <div className="mt-2">
            <Teddy
              mood={isOpen ? 'amazed' : 'excited'}
              shake={!isOpen}
              size={isOpen ? 132 : 148}
              bounceTrigger={bounceCount}
              ariaLabel={
                isOpen
                  ? 'Teddy amazed with sparkling eyes'
                  : 'Teddy shaking excitedly waiting for you to open the gift'
              }
            />
          </div>

          {/* Interactive Present — no image, wishes text, or voucher cards */}
          <div className="w-full">
            <GiftBox
              isOpen={isOpen}
              onOpen={handleOpenGift}
              tapPrompt={birthdayConfig.giftScreen.tapPrompt}
            />
          </div>
        </div>
      </section>

      {/* Full-screen Drone Show revealed after the gift box opens */}
      <AnimatePresence>
        {showDrone && (
          <DroneShow
            photoSrc={birthdayConfig.droneShow.photoSrc}
            droneName={birthdayConfig.droneShow.name}
            introLines={birthdayConfig.droneShow.introLines}
            afterMessage={birthdayConfig.droneShow.afterMessage}
            audioRef={droneAudioRef}
            onReplay={handleReplayAll}
          />
        )}
      </AnimatePresence>
    </>
  );
}
