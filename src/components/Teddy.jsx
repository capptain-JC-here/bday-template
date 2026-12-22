import { useEffect, useId, useRef, useState } from 'react';
import { animate, motion, useReducedMotion } from 'framer-motion';

const OPEN_EYE_MOODS = new Set(['idle', 'curious', 'excited', 'dancing', 'emotional']);

// Shoulder sockets positioned high below the head, well inside the upper torso
// (torso ellipse: cx=110, cy=166, rx=52, ry=44 -> edge at y=146 is x=63.5 / 156.5)
const LEFT_SHOULDER = { x: 76, y: 146 };
const RIGHT_SHOULDER = { x: 144, y: 146 };

// Single closed, filled, tapered plush capsule arm drawn straight down from (0, 0).
// Short and chubby, rounded shoulder cap (r=14.5) and rounded paw end at y=36 (r=12).
const ARM_CAPSULE_PATH =
  'M -14.5 0 A 14.5 14.5 0 0 1 14.5 0 C 15 12 13.5 25 12 36 A 12 12 0 0 1 -12 36 C -13.5 25 -15 12 -14.5 0 Z';

/**
 * Reusable plush Arm anchored at local (0, 0) and mirrored for the right side.
 * Drives the native SVG `transform="rotate(deg 0 0)"` attribute directly via
 * Framer Motion's `animate()` so the shoulder socket NEVER drifts off (0, 0)
 * in any browser, scale, or animation frame.
 *
 * Positive `angle` swings the arm outward & upward from the shoulder;
 * negative `angle` swings it inward across the chest/tummy.
 */
function Arm({
  side,
  shoulder,
  angle,
  transition,
  furFill,
  showPhoto = false,
  showPawPad = true,
  reduceMotion = false,
}) {
  const isRight = side === 'right';
  const groupRef = useRef(null);
  const currentAngleRef = useRef(Array.isArray(angle) ? angle[0] : angle);

  useEffect(() => {
    const el = groupRef.current;
    if (!el) return undefined;

    const applyAngle = (deg) => {
      currentAngleRef.current = deg;
      el.setAttribute('transform', `rotate(${deg.toFixed(2)} 0 0)`);
    };

    if (reduceMotion) {
      const target = Array.isArray(angle) ? angle[0] : angle;
      applyAngle(target);
      return undefined;
    }

    const controls = animate(currentAngleRef.current, angle, {
      ...transition,
      onUpdate: applyAngle,
    });

    return () => {
      controls.stop();
    };
  }, [angle, transition, reduceMotion]);

  const initialAngle = Array.isArray(angle) ? angle[0] : angle;

  return (
    <g
      transform={
        isRight
          ? `translate(${shoulder.x}, ${shoulder.y}) scale(-1, 1)`
          : `translate(${shoulder.x}, ${shoulder.y})`
      }
    >
      <g ref={groupRef} transform={`rotate(${initialAngle} 0 0)`}>
        {/* Single filled, closed, tapered capsule arm */}
        <path d={ARM_CAPSULE_PATH} fill={furFill} />

        {/* Paw pad & toe beans nestled inside the rounded end of the arm */}
        {showPawPad && (
          <g>
            <ellipse cx="0" cy="38.5" rx="6.4" ry="5.3" fill="#F9B5C7" />
            <circle cx="-4.5" cy="31.8" r="1.85" fill="#F9B5C7" />
            <circle cx="0" cy="30" r="1.95" fill="#F9B5C7" />
            <circle cx="4.5" cy="31.8" r="1.85" fill="#F9B5C7" />
          </g>
        )}

        {/* Optional Polaroid photograph gripped directly by the right paw */}
        {showPhoto && (
          <g transform="translate(0, 38) rotate(-66) scale(-1, 1)">
            <rect
              x="-21"
              y="-34"
              width="42"
              height="46"
              rx="5"
              fill="#FFFDFB"
              stroke="#F4CADB"
              strokeWidth="2.2"
            />
            <rect x="-16" y="-29" width="32" height="28" rx="3" fill="#FFE6F0" />
            <path
              d="M0 -18 C0 -23 -8.5 -24 -8.5 -17 C-8.5 -11 0 -7 0 -4 C0 -7 8.5 -11 8.5 -17 C8.5 -24 0 -23 0 -18 Z"
              fill="#F577A8"
            />
          </g>
        )}
      </g>
    </g>
  );
}

/**
 * Signature Soft 2D Kawaii Teddy Mascot
 * Consistent proportions, warm caramel fur, cream muzzle/tummy, pink blush,
 * and signature pink heart accessory across all 12 expressions & poses.
 */
export function Teddy({
  mood = 'idle',
  size = 190,
  waving = false,
  clapping = false,
  shy = false,
  shake = false,
  prop = null,
  bounceTrigger = 0,
  className = '',
  ariaLabel = 'Adorable kawaii teddy bear mascot',
}) {
  const uid = useId().replace(/:/g, '');
  const reduceMotion = useReducedMotion();
  const [isBlinking, setIsBlinking] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [extraBlush, setExtraBlush] = useState(false);

  const canBlink = !reduceMotion && OPEN_EYE_MOODS.has(mood);
  const canExtraBlush = !reduceMotion && prop === 'photo';

  // Subtle natural blinking on open-eye moods
  useEffect(() => {
    if (!canBlink) return undefined;

    let timeoutId;
    let blinkEndId;
    const scheduleBlink = () => {
      const delay = 2600 + Math.random() * 2400;
      timeoutId = window.setTimeout(() => {
        setIsBlinking(true);
        blinkEndId = window.setTimeout(() => {
          setIsBlinking(false);
          scheduleBlink();
        }, 145);
      }, delay);
    };
    scheduleBlink();
    return () => {
      window.clearTimeout(timeoutId);
      window.clearTimeout(blinkEndId);
    };
  }, [canBlink]);

  // Occasional warm blush while holding a photograph
  useEffect(() => {
    if (!canExtraBlush) return undefined;
    const id = window.setInterval(() => {
      setExtraBlush((prev) => !prev);
    }, 3400);
    return () => window.clearInterval(id);
  }, [canExtraBlush]);

  const effectiveBlink = canBlink && isBlinking;
  const effectiveExtraBlush = canExtraBlush && extraBlush;

  // Whole-character body choreography per mood
  const bodyAnimate = (() => {
    if (reduceMotion) return { y: 0, x: 0, rotate: 0, scaleY: 1, scaleX: 1, scale: 1 };
    if (shake) {
      return {
        x: [0, -2.5, 2.5, -2.5, 2.5, 0],
        y: [0, -2, 0, -2, 0],
        rotate: [0, -1.8, 1.8, -1.8, 1.8, 0],
        transition: { duration: 0.78, repeat: Infinity, repeatDelay: 0.55 },
      };
    }
    switch (mood) {
      case 'excited':
        return {
          y: [0, -11, 0, -5, 0],
          scaleY: [1, 1.04, 0.97, 1.02, 1],
          scaleX: [1, 0.98, 1.03, 0.99, 1],
          transition: { duration: 1.05, repeat: Infinity, ease: 'easeInOut' },
        };
      case 'dancing':
        return {
          y: [0, -8, 0, -8, 0],
          rotate: [-4, 4, -4],
          scaleY: [1, 1.028, 0.978, 1.028, 1],
          transition: { duration: 0.9, repeat: Infinity, ease: 'easeInOut' },
        };
      case 'crying':
        return {
          x: [0, -1.8, 1.8, -1.8, 1.8, 0],
          y: [0, 1.5, 0, 1.5, 0],
          transition: { duration: 0.45, repeat: Infinity, ease: 'easeInOut' },
        };
      case 'confused':
        return {
          rotate: [-1.8, 1.8, -1.8],
          y: [0, -2, 0],
          transition: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' },
        };
      case 'amazed':
        return {
          y: [0, -4.5, 0],
          scale: [1, 1.025, 1],
          transition: { duration: 1.5, repeat: Infinity, ease: 'easeInOut' },
        };
      case 'blowing':
        return {
          scaleX: [1, 1.025, 1],
          scaleY: [1, 0.985, 1],
          y: [0, 1, 0],
          transition: { duration: 1.1, repeat: Infinity, ease: 'easeInOut' },
        };
      case 'sleeping':
        return {
          scaleY: [1, 1.025, 1],
          y: [0, 1.2, 0],
          transition: { duration: 3.4, repeat: Infinity, ease: 'easeInOut' },
        };
      case 'heartKiss':
        return {
          y: [0, -3.5, 0],
          rotate: [0, 2, 0],
          transition: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' },
        };
      default:
        return {
          y: [0, -2.5, 0],
          scaleY: [1, 1.015, 1],
          transition: { duration: 3.1, repeat: Infinity, ease: 'easeInOut' },
        };
    }
  })();

  // Head tilt logic (curious/confused/hover/emotional)
  const headRotate = (() => {
    if (isHovered && !reduceMotion) return -6.5;
    if (mood === 'curious') return 7;
    if (mood === 'confused') return -8;
    if (mood === 'emotional') return 3.5;
    if (mood === 'sleeping') return 6;
    if (mood === 'heartKiss') return -3;
    if (prop === 'photo') return 3;
    return 0;
  })();

  // Arm pose definitions (angles in mirrored shoulder space: + outward/up, - inward/chest)
  // Plus per-pose layering so raised arms stay visible in front of head/face!
  const poseConfig = (() => {
    // Screen-specific action overrides
    if (clapping) {
      return {
        left: reduceMotion ? -44 : [-20, -48, -20],
        right: reduceMotion ? -44 : [-20, -48, -20],
        leftLayer: 'front',
        rightLayer: 'front',
        transition: { duration: 0.44, repeat: Infinity, ease: 'easeInOut' },
      };
    }
    if (shy) {
      return {
        left: reduceMotion ? -40 : [-35, -45, -35],
        right: reduceMotion ? -40 : [-35, -45, -35],
        leftLayer: 'front',
        rightLayer: 'front',
        transition: { duration: 2.4, repeat: Infinity, ease: 'easeInOut' },
      };
    }
    if (prop === 'envelope') {
      return {
        left: -40,
        right: -40,
        leftLayer: 'front',
        rightLayer: 'front',
        transition: { type: 'spring', stiffness: 220, damping: 18 },
      };
    }
    if (prop === 'photo') {
      return {
        left: reduceMotion ? 22 : [20, 26, 20],
        right: reduceMotion ? 66 : [62, 70, 62],
        leftLayer: 'back',
        rightLayer: 'front',
        transition: { duration: 2.6, repeat: Infinity, ease: 'easeInOut' },
      };
    }

    // Standard 12 expression poses
    switch (mood) {
      case 'idle':
        return {
          left: reduceMotion ? 24 : [22, 27, 22],
          right: waving
            ? reduceMotion
              ? 122
              : [104, 134, 104]
            : reduceMotion
              ? 24
              : [22, 27, 22],
          leftLayer: 'back',
          rightLayer: waving ? 'front' : 'back',
          transition: waving
            ? { duration: 0.9, repeat: Infinity, ease: 'easeInOut' }
            : { duration: 3.1, repeat: Infinity, ease: 'easeInOut' },
        };
      case 'curious':
        // Left paw gently resting under the chin (leaving eyes & smile visible!)
        return {
          left: reduceMotion ? -102 : [-98, -106, -98],
          right: reduceMotion ? 24 : [22, 27, 22],
          leftLayer: 'front',
          rightLayer: 'back',
          transition: { duration: 2.4, repeat: Infinity, ease: 'easeInOut' },
        };
      case 'confused':
        // Right paw raised beside head near the '?'
        return {
          left: reduceMotion ? 24 : [22, 27, 22],
          right: reduceMotion ? 132 : [124, 140, 124],
          leftLayer: 'back',
          rightLayer: 'front',
          transition: { duration: 1.8, repeat: Infinity, ease: 'easeInOut' },
        };
      case 'excited':
        // Both arms raised outwards
        return {
          left: reduceMotion ? 120 : [108, 128, 108],
          right: reduceMotion ? 120 : [108, 128, 108],
          leftLayer: 'front',
          rightLayer: 'front',
          transition: { duration: 1.05, repeat: Infinity, ease: 'easeInOut' },
        };
      case 'crying':
        // Both paws up gently below the watery eyes/tears
        return {
          left: reduceMotion ? 164 : [156, 170, 156],
          right: reduceMotion ? 164 : [156, 170, 156],
          leftLayer: 'front',
          rightLayer: 'front',
          transition: { duration: 0.55, repeat: Infinity, ease: 'easeInOut' },
        };
      case 'happy':
        // Both slightly open (or right waving when used on Welcome screen)
        return {
          left: reduceMotion ? 44 : [38, 48, 38],
          right: waving
            ? reduceMotion
              ? 122
              : [104, 134, 104]
            : reduceMotion
              ? 44
              : [38, 48, 38],
          leftLayer: 'back',
          rightLayer: waving ? 'front' : 'back',
          transition: waving
            ? { duration: 0.9, repeat: Infinity, ease: 'easeInOut' }
            : { duration: 2.2, repeat: Infinity, ease: 'easeInOut' },
        };
      case 'dancing':
        // Arms swing alternately
        return {
          left: reduceMotion ? 42 : [36, 122, 36],
          right: reduceMotion ? 122 : [122, 36, 122],
          leftLayer: 'front',
          rightLayer: 'front',
          transition: { duration: 0.9, repeat: Infinity, ease: 'easeInOut' },
        };
      case 'emotional':
        // Both paws softly together on chest framing the heart
        return {
          left: reduceMotion ? -46 : [-42, -50, -42],
          right: reduceMotion ? -46 : [-42, -50, -42],
          leftLayer: 'front',
          rightLayer: 'front',
          transition: { duration: 2.4, repeat: Infinity, ease: 'easeInOut' },
        };
      case 'amazed':
        // Both paws up cradling cheeks
        return {
          left: reduceMotion ? 150 : [144, 154, 144],
          right: reduceMotion ? 150 : [144, 154, 144],
          leftLayer: 'front',
          rightLayer: 'front',
          transition: { duration: 1.5, repeat: Infinity, ease: 'easeInOut' },
        };
      case 'sleeping':
        // Both resting low on tummy
        return {
          left: reduceMotion ? -26 : [-23, -29, -23],
          right: reduceMotion ? -26 : [-23, -29, -23],
          leftLayer: 'front',
          rightLayer: 'front',
          transition: { duration: 3.4, repeat: Infinity, ease: 'easeInOut' },
        };
      case 'blowing':
        // Both slightly back behind body
        return {
          left: reduceMotion ? 12 : [8, 16, 8],
          right: reduceMotion ? 12 : [8, 16, 8],
          leftLayer: 'back',
          rightLayer: 'back',
          transition: { duration: 1.1, repeat: Infinity, ease: 'easeInOut' },
        };
      case 'heartKiss':
        // Right paw starts gently near mouth (-112°), then sweeps UP & outward (+116° = -244°)
        return {
          left: waving
            ? reduceMotion
              ? 122
              : [104, 134, 104]
            : reduceMotion
              ? 24
              : [22, 27, 22],
          right: reduceMotion ? 116 : [-110, -110, -244, -244, -110],
          leftLayer: waving ? 'front' : 'back',
          rightLayer: 'front',
          transition: {
            duration: 2.2,
            repeat: Infinity,
            ease: 'easeInOut',
            times: [0, 0.25, 0.55, 0.78, 1],
          },
        };
      default:
        return {
          left: 24,
          right: 24,
          leftLayer: 'back',
          rightLayer: 'back',
          transition: { duration: 3.1, repeat: Infinity, ease: 'easeInOut' },
        };
    }
  })();

  const blushOpacity =
    effectiveExtraBlush || ['happy', 'emotional', 'amazed', 'blowing', 'heartKiss', 'crying'].includes(mood)
      ? 0.85
      : 0.58;

  const cheekScale = mood === 'blowing' ? 1.32 : effectiveExtraBlush ? 1.12 : 1;

  const renderEyes = () => {
    if (effectiveBlink || ['happy', 'sleeping', 'blowing'].includes(mood)) {
      const curve = mood === 'sleeping' ? 6 : -6;
      return (
        <g stroke="#3B251F" strokeWidth="4.2" strokeLinecap="round" fill="none">
          <path d={`M78 ${mood === 'sleeping' ? 92 : 95} Q86 ${95 + curve} 94 ${mood === 'sleeping' ? 92 : 95}`} />
          <path d={`M126 ${mood === 'sleeping' ? 92 : 95} Q134 ${95 + curve} 142 ${mood === 'sleeping' ? 92 : 95}`} />
        </g>
      );
    }

    if (mood === 'crying') {
      return (
        <g>
          <ellipse cx="86" cy="94" rx="10" ry="11" fill="#3B251F" />
          <ellipse cx="134" cy="94" rx="10" ry="11" fill="#3B251F" />
          <ellipse cx="86" cy="100" rx="8.5" ry="4" fill="#9BD7FA" opacity="0.88" />
          <ellipse cx="134" cy="100" rx="8.5" ry="4" fill="#9BD7FA" opacity="0.88" />
          <circle cx="82.5" cy="90" r="3.8" fill="#FFFFFF" />
          <circle cx="90" cy="97" r="1.9" fill="#FFFFFF" />
          <circle cx="130.5" cy="90" r="3.8" fill="#FFFFFF" />
          <circle cx="138" cy="97" r="1.9" fill="#FFFFFF" />
          <path d="M74 79 Q82 73 92 78" stroke="#6E4431" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          <path d="M146 79 Q138 73 128 78" stroke="#6E4431" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          {!reduceMotion ? (
            <>
              <motion.path
                d="M78 103 C75 110 73 114 78 118 C83 114 81 110 78 103 Z"
                fill="#8AD1FA"
                animate={{ y: [0, 26], opacity: [0.95, 0] }}
                transition={{ duration: 0.9, repeat: Infinity, ease: 'easeIn' }}
              />
              <motion.path
                d="M142 103 C139 110 137 114 142 118 C147 114 145 110 142 103 Z"
                fill="#8AD1FA"
                animate={{ y: [0, 26], opacity: [0.95, 0] }}
                transition={{ duration: 0.9, repeat: Infinity, delay: 0.38, ease: 'easeIn' }}
              />
            </>
          ) : (
            <>
              <path d="M78 105 C75 112 73 116 78 120 C83 116 81 112 78 105 Z" fill="#8AD1FA" />
              <path d="M142 105 C139 112 137 116 142 120 C147 116 145 112 142 105 Z" fill="#8AD1FA" />
            </>
          )}
        </g>
      );
    }

    if (mood === 'heartKiss') {
      return (
        <g>
          <path d="M77 95 Q86 87 95 95" stroke="#3B251F" strokeWidth="4.2" strokeLinecap="round" fill="none" />
          <ellipse cx="134" cy="94" rx="9" ry="10" fill="#3B251F" />
          <circle cx="131" cy="90" r="3.6" fill="#FFFFFF" />
          <circle cx="138" cy="98" r="1.8" fill="#FFFFFF" />
        </g>
      );
    }

    if (mood === 'amazed') {
      return (
        <g>
          <ellipse cx="86" cy="94" rx="11" ry="12" fill="#3B251F" />
          <ellipse cx="134" cy="94" rx="11" ry="12" fill="#3B251F" />
          <path d="M86 86 L87.8 90.2 L92 92 L87.8 93.8 L86 98 L84.2 93.8 L80 92 L84.2 90.2 Z" fill="#FFF7D6" />
          <path d="M134 86 L135.8 90.2 L140 92 L135.8 93.8 L134 98 L132.2 93.8 L128 92 L132.2 90.2 Z" fill="#FFF7D6" />
          <circle cx="91" cy="99" r="1.8" fill="#FFFFFF" />
          <circle cx="139" cy="99" r="1.8" fill="#FFFFFF" />
        </g>
      );
    }

    if (mood === 'emotional') {
      return (
        <g>
          <ellipse cx="86" cy="95" rx="10.2" ry="11.5" fill="#3B251F" />
          <ellipse cx="134" cy="95" rx="10.2" ry="11.5" fill="#3B251F" />
          <ellipse cx="86" cy="101.5" rx="7.2" ry="2.8" fill="#FFD3E6" opacity="0.65" />
          <ellipse cx="134" cy="101.5" rx="7.2" ry="2.8" fill="#FFD3E6" opacity="0.65" />
          <circle cx="82.5" cy="90" r="4.2" fill="#FFFFFF" />
          <circle cx="90" cy="97.5" r="2.2" fill="#FFFFFF" />
          <circle cx="130.5" cy="90" r="4.2" fill="#FFFFFF" />
          <circle cx="138" cy="97.5" r="2.2" fill="#FFFFFF" />
          <path d="M75 79 Q84 74 93 79" stroke="#6E4431" strokeWidth="2.8" strokeLinecap="round" fill="none" opacity="0.8" />
          <path d="M145 79 Q136 74 127 79" stroke="#6E4431" strokeWidth="2.8" strokeLinecap="round" fill="none" opacity="0.8" />
        </g>
      );
    }

    if (mood === 'confused') {
      return (
        <g>
          <ellipse cx="86" cy="94" rx="9.5" ry="10.2" fill="#3B251F" />
          <ellipse cx="134" cy="94" rx="7.8" ry="8.4" fill="#3B251F" />
          <circle cx="83" cy="90" r="3.4" fill="#FFFFFF" />
          <circle cx="131.5" cy="90.8" r="2.8" fill="#FFFFFF" />
          <path d="M75 77 Q85 72 95 77" stroke="#6E4431" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          <path d="M126 81 L143 78" stroke="#6E4431" strokeWidth="3.2" strokeLinecap="round" fill="none" />
        </g>
      );
    }

    const eyeRy = mood === 'excited' ? 11.2 : 10;
    const eyeRx = mood === 'excited' ? 9.8 : 9;
    return (
      <g>
        <ellipse cx="86" cy="94" rx={eyeRx} ry={eyeRy} fill="#3B251F" />
        <ellipse cx="134" cy="94" rx={eyeRx} ry={eyeRy} fill="#3B251F" />
        <circle cx="82.8" cy="90" r="3.8" fill="#FFFFFF" />
        <circle cx="89.5" cy="97.5" r="1.9" fill="#FFFFFF" />
        <circle cx="130.8" cy="90" r="3.8" fill="#FFFFFF" />
        <circle cx="137.5" cy="97.5" r="1.9" fill="#FFFFFF" />
        {mood === 'curious' && (
          <path d="M125 77 Q134 71 144 77" stroke="#6E4431" strokeWidth="3" strokeLinecap="round" fill="none" />
        )}
      </g>
    );
  };

  const renderMouth = () => {
    if (mood === 'crying') {
      return (
        <path
          d="M99 116 Q104 111 110 115 Q116 111 121 116"
          stroke="#4A2E25"
          strokeWidth="3.1"
          strokeLinecap="round"
          fill="none"
        />
      );
    }
    if (mood === 'confused') {
      return (
        <path
          d="M101 115 Q106 112 110 115 Q114 118 119 114"
          stroke="#4A2E25"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />
      );
    }
    if (mood === 'blowing' || mood === 'amazed') {
      return <ellipse cx="110" cy="115" rx="4.5" ry="4" fill="#F289A7" stroke="#4A2E25" strokeWidth="2.4" />;
    }
    if (mood === 'heartKiss') {
      return (
        <path
          d="M104 114 Q109 110 110 114 Q112 110 116 114 Q112 119 109 117"
          stroke="#4A2E25"
          strokeWidth="2.8"
          strokeLinecap="round"
          fill="none"
        />
      );
    }
    if (mood === 'excited' || mood === 'dancing' || mood === 'happy') {
      return (
        <g>
          <path
            d="M100 112 Q110 125 120 112 Z"
            fill="#F48AA8"
            stroke="#4A2E25"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M104 113 Q110 116 116 113" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
        </g>
      );
    }
    return (
      <path
        d="M101 112 Q105.5 117 110 112 Q114.5 117 119 112"
        stroke="#4A2E25"
        strokeWidth="2.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    );
  };

  const furFill = `url(#${uid}-fur)`;

  const leftTransition =
    mood === 'heartKiss' && waving
      ? { duration: 0.9, repeat: Infinity, ease: 'easeInOut' }
      : poseConfig.transition;

  const rightTransition = poseConfig.transition;

  return (
    <motion.div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      style={{ width: size, height: size * 1.04 }}
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      animate={bounceTrigger > 0 && !reduceMotion ? { scale: [1, 1.07, 0.96, 1] } : { scale: 1 }}
      transition={{ duration: 0.36 }}
      role="img"
      aria-label={ariaLabel}
    >
      <motion.svg
        key={bounceTrigger}
        viewBox="0 0 220 230"
        className="w-full h-full overflow-visible drop-shadow-[0_14px_22px_rgba(155,88,108,0.22)]"
        animate={bodyAnimate}
        style={{ transformOrigin: '50% 88%' }}
      >
        <defs>
          <radialGradient id={`${uid}-fur`} cx="45%" cy="32%" r="72%">
            <stop offset="0%" stopColor="#DDA273" />
            <stop offset="68%" stopColor="#C88758" />
            <stop offset="100%" stopColor="#AD6C42" />
          </radialGradient>
          <radialGradient id={`${uid}-cream`} cx="50%" cy="35%" r="68%">
            <stop offset="0%" stopColor="#FFFBF2" />
            <stop offset="100%" stopColor="#F8E1C4" />
          </radialGradient>
          <radialGradient id={`${uid}-heart`} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FF9AC3" />
            <stop offset="60%" stopColor="#F4689E" />
            <stop offset="100%" stopColor="#DE4C86" />
          </radialGradient>
          <radialGradient id={`${uid}-blush`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FF8FB1" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#FF8FB1" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Ground soft shadow */}
        <ellipse cx="110" cy="212" rx="58" ry="11" fill="#D9A0B6" opacity="0.28" />

        {/* Back layer arms (resting / happy open / blowing) tucked naturally behind body */}
        {poseConfig.leftLayer === 'back' && (
          <Arm
            side="left"
            shoulder={LEFT_SHOULDER}
            angle={poseConfig.left}
            transition={leftTransition}
            furFill={furFill}
            reduceMotion={reduceMotion}
          />
        )}
        {poseConfig.rightLayer === 'back' && (
          <Arm
            side="right"
            shoulder={RIGHT_SHOULDER}
            angle={poseConfig.right}
            transition={rightTransition}
            furFill={furFill}
            reduceMotion={reduceMotion}
          />
        )}

        {/* Chubby rounded teddy torso */}
        <ellipse cx="110" cy="166" rx="52" ry="44" fill={furFill} />

        {/* Cream tummy patch */}
        <ellipse cx="110" cy="169" rx="33" ry="30" fill={`url(#${uid}-cream)`} />

        {/* Signature Pink Heart Accessory on tummy */}
        <g transform="translate(110 165)">
          <motion.path
            d="M0 -8 C0 -17 -15 -19 -15 -6 C-15 5 0 13 0 18 C0 13 15 5 15 -6 C15 -19 0 -17 0 -8 Z"
            fill={`url(#${uid}-heart)`}
            style={{ transformOrigin: '0px 0px' }}
            animate={
              !reduceMotion && (mood === 'emotional' || mood === 'heartKiss' || mood === 'happy')
                ? { scale: [1, 1.12, 1] }
                : { scale: 1 }
            }
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
          />
          <ellipse cx="-6.5" cy="-8.5" rx="3.2" ry="1.8" transform="rotate(-28 -6.5 -8.5)" fill="#FFE4F0" opacity="0.85" />
        </g>

        {/* Tiny feet securely planted to lower torso */}
        <g>
          <ellipse cx="77" cy="203" rx="20" ry="14" fill={furFill} />
          <ellipse cx="77" cy="204" rx="11" ry="8" fill="#F9B5C7" opacity="0.92" />
          <ellipse cx="143" cy="203" rx="20" ry="14" fill={furFill} />
          <ellipse cx="143" cy="204" rx="11" ry="8" fill="#F9B5C7" opacity="0.92" />
        </g>

        {/* Held envelope wrapped in static outer <g> so Framer Motion y-float preserves position */}
        {prop === 'envelope' && (
          <g transform="translate(76 164)">
            <motion.g
              animate={reduceMotion ? {} : { y: [0, -2, 0] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
            >
              <rect x="0" y="0" width="68" height="44" rx="8" fill="#FFE8F1" stroke="#F4B0CB" strokeWidth="2.2" />
              <path d="M3 5 L34 26 L65 5" fill="none" stroke="#F097BA" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M34 21 C34 16 26 15 26 21 C26 26 34 30 34 32 C34 30 42 26 42 21 C42 15 34 16 34 21 Z" fill="#EC5F99" />
            </motion.g>
          </g>
        )}

        {/* Head Group pivoting cleanly around neck (110, 118) */}
        <g transform="translate(110, 118)">
          <motion.g
            style={{ transformOrigin: '0px 0px' }}
            animate={{ rotate: headRotate }}
            transition={{ type: 'spring', stiffness: 200, damping: 16 }}
          >
            <g transform="translate(-110, -118)">
              {/* Left Ear */}
              <g>
                <circle cx="62" cy="54" r="24" fill={furFill} />
                <circle cx="63" cy="55" r="13.5" fill="#F9B5C7" />
              </g>
              {/* Right Ear */}
              <g>
                <circle cx="158" cy="54" r="24" fill={furFill} />
                <circle cx="157" cy="55" r="13.5" fill="#F9B5C7" />
              </g>

              {/* Soft tiny hair tuft on crown */}
              <path d="M104 37 Q110 27 116 37 Q113 31 119 36" stroke="#C88758" strokeWidth="5" strokeLinecap="round" fill="none" />

              {/* Round Chubby Head */}
              <ellipse cx="110" cy="92" rx="64" ry="56" fill={furFill} />

              {/* Cream Muzzle */}
              <ellipse cx="110" cy="110" rx="28" ry="20" fill={`url(#${uid}-cream)`} />

              {/* Rosy Blush Cheeks centered at local origin */}
              <g transform="translate(68, 108)">
                <motion.ellipse
                  cx="0"
                  cy="0"
                  rx="14"
                  ry="9"
                  fill={`url(#${uid}-blush)`}
                  animate={{ opacity: blushOpacity, scale: cheekScale }}
                  style={{ transformOrigin: '0px 0px' }}
                />
              </g>
              <g transform="translate(152, 108)">
                <motion.ellipse
                  cx="0"
                  cy="0"
                  rx="14"
                  ry="9"
                  fill={`url(#${uid}-blush)`}
                  animate={{ opacity: blushOpacity, scale: cheekScale }}
                  style={{ transformOrigin: '0px 0px' }}
                />
              </g>

              {/* Eyes */}
              {renderEyes()}

              {/* Tiny shiny nose */}
              <ellipse cx="110" cy="103" rx="6.8" ry="5" fill="#4A2E25" />
              <ellipse cx="108" cy="101.4" rx="2.4" ry="1.3" fill="#FFF" opacity="0.55" />

              {/* Mouth */}
              {renderMouth()}
            </g>
          </motion.g>
        </g>

        {/* Front layer arms (raised, waving, dancing, crying, cheeks, chin, chest, tummy, props) */}
        {poseConfig.leftLayer === 'front' && (
          <Arm
            side="left"
            shoulder={LEFT_SHOULDER}
            angle={poseConfig.left}
            transition={leftTransition}
            furFill={furFill}
            reduceMotion={reduceMotion}
          />
        )}
        {poseConfig.rightLayer === 'front' && (
          <Arm
            side="right"
            shoulder={RIGHT_SHOULDER}
            angle={poseConfig.right}
            transition={rightTransition}
            furFill={furFill}
            showPhoto={prop === 'photo'}
            reduceMotion={reduceMotion}
          />
        )}

        {/* Mood Accent Particles */}
        {!reduceMotion && (mood === 'confused' || mood === 'curious') && (
          <motion.text
            x="182"
            y="44"
            fontSize="26"
            fontWeight="800"
            fill="#F472A0"
            fontFamily="Fredoka, sans-serif"
            animate={{ y: [0, -7, 0], rotate: [-8, 8, -8] }}
            transition={{ duration: 1.6, repeat: Infinity }}
          >
            ?
          </motion.text>
        )}

        {!reduceMotion && mood === 'sleeping' && (
          <motion.g fill="#A98EDB" fontFamily="Fredoka, sans-serif" fontWeight="700">
            <motion.text
              x="166"
              y="56"
              fontSize="18"
              animate={{ y: [0, -14], opacity: [0.9, 0] }}
              transition={{ duration: 2.2, repeat: Infinity }}
            >
              z
            </motion.text>
            <motion.text
              x="182"
              y="42"
              fontSize="24"
              animate={{ y: [0, -16], opacity: [0.9, 0] }}
              transition={{ duration: 2.2, delay: 0.9, repeat: Infinity }}
            >
              Z
            </motion.text>
          </motion.g>
        )}

        {!reduceMotion && mood === 'blowing' && (
          <motion.g stroke="#F8BDD6" strokeWidth="3.4" strokeLinecap="round" fill="none">
            <motion.path
              d="M128 115 Q148 108 168 115"
              animate={{ x: [0, 26], opacity: [0.95, 0] }}
              transition={{ duration: 0.85, repeat: Infinity }}
            />
            <motion.path
              d="M130 122 Q152 127 174 119"
              animate={{ x: [0, 30], opacity: [0.85, 0] }}
              transition={{ duration: 0.95, delay: 0.25, repeat: Infinity }}
            />
            <motion.circle
              cx="164"
              cy="110"
              r="3"
              fill="#FFD7E8"
              stroke="none"
              animate={{ x: [0, 30], y: [0, -6], opacity: [0.9, 0] }}
              transition={{ duration: 0.9, delay: 0.15, repeat: Infinity }}
            />
          </motion.g>
        )}

        {/* Heart kiss floating heart wrapped in static outer <g> to preserve translate(136 106) */}
        {!reduceMotion && mood === 'heartKiss' && (
          <g transform="translate(136 106)">
            <motion.g
              animate={{ x: [0, 32], y: [0, -24], scale: [0.6, 1.25], opacity: [1, 0] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: 'easeOut' }}
            >
              <path
                d="M0 -4 C0 -10 -10 -11 -10 -3 C-10 3 0 8 0 11 C0 8 10 3 10 -3 C10 -11 0 -10 0 -4 Z"
                fill="#F5679F"
              />
            </motion.g>
          </g>
        )}

        {!reduceMotion && mood === 'amazed' && (
          <g fill="#F8C864">
            <g transform="translate(34, 73)">
              <motion.path
                d="M0 -11 L3 -3 L11 0 L3 3 L0 11 L-3 3 L-11 0 L-3 -3 Z"
                animate={{ scale: [0.8, 1.2, 0.8], opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 1.2, repeat: Infinity }}
                style={{ transformOrigin: '0px 0px' }}
              />
            </g>
            <g transform="translate(188, 63)">
              <motion.path
                d="M0 -11 L3 -3 L11 0 L3 3 L0 11 L-3 3 L-11 0 L-3 -3 Z"
                animate={{ scale: [1.1, 0.75, 1.1], opacity: [0.9, 0.4, 0.9] }}
                transition={{ duration: 1.2, delay: 0.4, repeat: Infinity }}
                style={{ transformOrigin: '0px 0px' }}
              />
            </g>
          </g>
        )}

        {!reduceMotion && mood === 'dancing' && (
          <g fill="#F279AA" fontSize="22" fontFamily="Fredoka, sans-serif">
            <motion.text
              x="26"
              y="68"
              animate={{ y: [0, -10, 0], rotate: [-10, 10, -10] }}
              transition={{ duration: 1.1, repeat: Infinity }}
            >
              ♪
            </motion.text>
            <motion.text
              x="180"
              y="64"
              fill="#A985E5"
              animate={{ y: [0, -10, 0], rotate: [10, -10, 10] }}
              transition={{ duration: 1.1, delay: 0.4, repeat: Infinity }}
            >
              ♫
            </motion.text>
          </g>
        )}
      </motion.svg>
    </motion.div>
  );
}
