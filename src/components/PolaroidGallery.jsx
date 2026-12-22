import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

/**
 * Scrapbook-style Polaroid Gallery with slight rotations, tape strips,
 * cute stickers, handwritten captions, and a viewport-centred lightbox modal
 * rendered via a React portal to document.body (so ancestor transforms and
 * backdrop-filter containers never offset `position: fixed` on mobile).
 */
export function PolaroidGallery({ memories = [] }) {
  const [selected, setSelected] = useState(null);

  // Lock background scrolling & support Escape key while lightbox is open
  useEffect(() => {
    if (!selected) return undefined;

    const scrollY = window.scrollY;
    const prevBodyStyle = {
      overflow: document.body.style.overflow,
      position: document.body.style.position,
      top: document.body.style.top,
      left: document.body.style.left,
      right: document.body.style.right,
      width: document.body.style.width,
    };
    const prevHtmlOverflow = document.documentElement.style.overflow;

    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollY}px`;
    document.body.style.left = '0';
    document.body.style.right = '0';
    document.body.style.width = '100%';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSelected(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyStyle.overflow;
      document.body.style.position = prevBodyStyle.position;
      document.body.style.top = prevBodyStyle.top;
      document.body.style.left = prevBodyStyle.left;
      document.body.style.right = prevBodyStyle.right;
      document.body.style.width = prevBodyStyle.width;
      window.scrollTo({ top: scrollY, behavior: 'instant' });
    };
  }, [selected]);

  const lightbox = (
    <AnimatePresence>
      {selected && (
        <motion.div
          key="polaroid-lightbox"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={() => setSelected(null)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#2b181d]/60 backdrop-blur-sm overscroll-none"
          style={{
            height: '100dvh',
            width: '100%',
            paddingTop: 'max(16px, env(safe-area-inset-top))',
            paddingBottom: 'max(16px, env(safe-area-inset-bottom))',
            paddingLeft: 'max(16px, env(safe-area-inset-left))',
            paddingRight: 'max(16px, env(safe-area-inset-right))',
          }}
          role="dialog"
          aria-modal="true"
          aria-label={`Memory detail: ${selected.date}`}
        >
          <motion.div
            initial={{ scale: 0.88, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 280, damping: 24 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[360px] sm:max-w-sm max-h-full bg-white rounded-2xl shadow-2xl border border-pink-100 flex flex-col overflow-hidden"
          >
            {/* Always-visible header row inside modal so close button never clips off-screen */}
            <div className="flex items-center justify-between px-4 pt-3 pb-2 flex-shrink-0">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-rose-deep">
                <span className="text-base leading-none" aria-hidden="true">
                  {selected.sticker}
                </span>
                {selected.date}
              </span>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="w-9 h-9 rounded-full bg-blush-50 hover:bg-blush-100 text-plum-700 border border-pink-200 shadow-xs flex items-center justify-center transition flex-shrink-0"
                aria-label="Close memory preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable-safe body constrained inside 100dvh */}
            <div className="px-4 pb-5 overflow-y-auto overscroll-contain flex flex-col items-center">
              <div className="w-full rounded-xl bg-blush-50 border border-pink-100 flex items-center justify-center overflow-hidden">
                <img
                  src={selected.src}
                  alt={selected.alt}
                  className="max-h-[54dvh] w-full object-contain block"
                />
              </div>

              <p className="font-hand text-[23px] sm:text-[26px] leading-snug text-cocoa-900 mt-3 text-center">
                {selected.caption}
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7 w-full max-w-4xl mx-auto px-1">
        {memories.map((mem, idx) => (
          <motion.button
            key={mem.id}
            type="button"
            onClick={() => setSelected(mem)}
            initial={{ opacity: 0, y: 22, rotate: mem.rotation * 1.4 }}
            animate={{ opacity: 1, y: 0, rotate: mem.rotation }}
            whileHover={{ scale: 1.05, rotate: 0, zIndex: 20 }}
            whileTap={{ scale: 0.97 }}
            transition={{
              type: 'spring',
              stiffness: 220,
              damping: 20,
              delay: idx * 0.06,
            }}
            className="group relative bg-white p-3 pb-5 rounded-xl polaroid-shadow border border-pink-100/80 text-left focus-visible:ring-4 focus-visible:ring-blush-300"
            aria-label={`View memory ${mem.date}: ${mem.caption}`}
          >
            {/* Washi Tape strip */}
            <span
              className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-16 h-5 rounded-[3px] shadow-xs pointer-events-none"
              style={{
                backgroundColor: mem.tapeColor || 'rgba(255, 200, 224, 0.85)',
                transform: `translateX(-50%) rotate(${idx % 2 === 0 ? -3 : 3}deg)`,
              }}
              aria-hidden="true"
            />

            {/* Decorative corner sticker */}
            <span
              className="absolute -right-2 -top-2 text-xl drop-shadow-xs transition-transform duration-300 group-hover:scale-125 group-hover:rotate-12 pointer-events-none"
              aria-hidden="true"
            >
              {mem.sticker}
            </span>

            {/* Photo frame — object-top keeps faces visible without stretching */}
            <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-blush-50 border border-pink-100/60">
              <img
                src={mem.src}
                alt={mem.alt}
                loading="lazy"
                className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
              />
            </div>

            {/* Handwritten caption */}
            <div className="pt-3 px-1">
              <p className="font-hand text-[22px] leading-snug text-cocoa-900">
                {mem.caption}
              </p>
              <p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-rose-deep">
                {mem.date}
              </p>
            </div>
          </motion.button>
        ))}
      </div>

      {typeof document !== 'undefined' ? createPortal(lightbox, document.body) : null}
    </>
  );
}
