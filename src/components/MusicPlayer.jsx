import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Music, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { birthdayConfig } from '../config/birthday';
import { GentleMusicBox } from '../utils/musicBox';

/**
 * Optional, persistent background music controller.
 * - Never autoplays.
 * - Exposes `pause()` via ref so the drone show pauses background music cleanly.
 * - Uses public/audio/birthday-song.mp3 when enabled; otherwise runs the built-in music box.
 */
export const MusicPlayer = forwardRef(function MusicPlayer({ hidden = false }, ref) {
  const reduceMotion = useReducedMotion();
  const audioRef = useRef(null);
  const musicBoxRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const hasCustomAudio = Boolean(
    birthdayConfig.music.useCustomAudioFile && birthdayConfig.music.src,
  );
  const [mode, setMode] = useState(hasCustomAudio ? 'audio' : 'musicbox');

  useEffect(() => {
    musicBoxRef.current = new GentleMusicBox();
    return () => {
      musicBoxRef.current?.dispose();
    };
  }, []);

  const pausePlayback = () => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    musicBoxRef.current?.pause();
    setIsPlaying(false);
  };

  useImperativeHandle(ref, () => ({
    pause: pausePlayback,
  }));

  const togglePlay = async () => {
    if (isPlaying) {
      pausePlayback();
      return;
    }

    if (mode === 'audio' && audioRef.current) {
      try {
        audioRef.current.muted = isMuted;
        audioRef.current.volume = 0.55;
        await audioRef.current.play();
        setIsPlaying(true);
        return;
      } catch {
        setMode('musicbox');
      }
    }

    musicBoxRef.current?.setMuted(isMuted);
    musicBoxRef.current?.start();
    setIsPlaying(true);
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (audioRef.current) {
      audioRef.current.muted = nextMuted;
    }
    musicBoxRef.current?.setMuted(nextMuted);
  };

  return (
    <div
      className={`fixed z-40 bottom-3.5 right-3.5 sm:bottom-5 sm:right-5 flex items-center gap-1.5 rounded-full bg-white/82 backdrop-blur-lg border border-pink-200/90 shadow-[0_10px_28px_-10px_rgba(205,98,142,0.45)] px-2.5 py-2 ${
        hidden ? 'hidden' : ''
      }`}
      style={{
        marginBottom: 'env(safe-area-inset-bottom)',
        marginRight: 'env(safe-area-inset-right)',
      }}
      role="region"
      aria-label="Optional birthday music player"
    >
      {hasCustomAudio && (
        <audio
          ref={audioRef}
          src={birthdayConfig.music.src}
          loop
          preload="none"
          onError={() => {
            if (mode === 'audio') setMode('musicbox');
          }}
        />
      )}

      <motion.button
        type="button"
        onClick={togglePlay}
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.93 }}
        className="w-9 h-9 rounded-full btn-pink flex items-center justify-center flex-shrink-0"
        aria-label={isPlaying ? 'Pause music' : 'Play birthday music'}
        title={isPlaying ? 'Pause music' : 'Play gentle birthday music'}
      >
        {isPlaying ? (
          <Pause className="w-4 h-4 fill-white" />
        ) : (
          <Play className="w-4 h-4 fill-white ml-0.5" />
        )}
      </motion.button>

      <div className="hidden sm:flex items-center gap-2 px-1">
        <div className="flex items-end gap-[2.5px] h-4 w-4 justify-center" aria-hidden="true">
          {isPlaying && !isMuted && !reduceMotion ? (
            <>
              <span className="w-[3px] rounded-full bg-blush-400 animate-music-bar" style={{ animationDelay: '0s' }} />
              <span className="w-[3px] rounded-full bg-blush-500 animate-music-bar" style={{ animationDelay: '0.2s' }} />
              <span className="w-[3px] rounded-full bg-purple-400 animate-music-bar" style={{ animationDelay: '0.35s' }} />
            </>
          ) : (
            <Music className="w-3.5 h-3.5 text-blush-400" />
          )}
        </div>
        <span className="text-[11px] font-bold text-cocoa-700 leading-none whitespace-nowrap">
          {isPlaying ? (mode === 'musicbox' ? 'Music Box' : 'Playing') : 'Music'}
        </span>
      </div>

      <button
        type="button"
        onClick={toggleMute}
        className="w-8 h-8 rounded-full hover:bg-blush-50 flex items-center justify-center text-cocoa-600 hover:text-blush-500 transition"
        aria-label={isMuted ? 'Unmute music' : 'Mute music'}
        title={isMuted ? 'Unmute' : 'Mute'}
      >
        {isMuted ? (
          <VolumeX className="w-4 h-4 text-rose-400" />
        ) : (
          <Volume2 className="w-4 h-4" />
        )}
      </button>
    </div>
  );
});
