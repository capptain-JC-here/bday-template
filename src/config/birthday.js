/**
 * Central Birthday Configuration
 * Every person-specific detail in the entire website lives here.
 * To make a birthday surprise for someone else, edit only this file
 * and swap the image files inside public/images/ (and optional audio).
 */
export const birthdayConfig = {
  // Browser tab title (injected into index.html automatically)
  pageTitle: 'Birthday Surprise 💗', // Text shown in browser tab & bookmarks

  // Recipient & sender details
  recipientName: 'Name', // Birthday person's name (shown in welcome heading)
  senderName: 'Your Name', // Your name / sign-off name
  birthdayDate: '1 January 2027', // Full date shown on the welcome badge
  shortDate: '1 Jan', // Short date pill shown in the top-left of Screen 1
  pin: '0000', // 4-digit secret unlock PIN (any 4 digits)

  // Screen 1: Secret PIN Unlock
  pinScreen: {
    heading: 'Someone has a little surprise for you...', // Main prompt heading
    subheading: 'But first, a tiny secret! 💗', // Supporting line under heading
    wrongPinMessage: 'Hehe! Not quite! Try once more! 🥺', // Shown when wrong PIN is entered
    successMessage: 'Yay! Unlocked just for you! 💗', // Shown briefly when PIN is right
    hint: 'Hint: Your 4-digit PIN (default: 0000)', // Revealed when tapping the heart/hint
  },

  // Screen 2: Yes / No Question
  questionScreen: {
    line1: 'Heyyy! Wait a second! 🥺👉👈', // Opening playful line
    line2: 'Someone has prepared a little surprise for you...', // Second playful line
    question: 'Would you like to see it?', // Main highlighted question
    noLabel: 'NO 🥺', // Dodging button text
    yesLabel: 'YES 💗', // Confirm button text
    yesMessage: "YAYYYYY!! I knew you'd say yes! 🥹💗", // Shown after pressing YES
    cryingLines: [ // Rotating lines shown when trying to tap NO
      'Hey! Wait don’t press that! 😭',
      'Teddy is literally tearing up right now! 🥺',
      'Wrong button, cutiee! Try the pink one! 💗',
      'Nope, can’t let you miss your surprise! 🥹',
    ],
  },

  // Screen 3: Birthday Welcome
  welcomeScreen: {
    subheading: 'Today is all about you!', // Handwritten line below the big birthday heading
    ctaLabel: 'Continue to your wish ✨', // Button leading to the birthday cake
  },

  // Screen 4: Make a Wish — Birthday Cake
  cakeScreen: {
    heading: "First, let's make a birthday wish! 🎂", // Main heading above the cake
    instruction: 'Close your eyes, make a wish and blowwww! ✨', // Instruction while candles are lit
    candleCount: 5, // Number of interactive candles on the cake
    blowButtonLabel: 'Blow out candles 💨', // Button alternative to tapping individual candles
    wishGrantedMessage: 'Yayyy! Happy Birthday! I hope your wish comes true! 🥹💗', // Shown once all candles are out
    ctaLabel: 'Open Memory Corner 💗', // Button leading to Memory Corner
  },

  // Screen 5: Memory Corner (photos live in public/images/)
  memoryScreen: {
    heading: 'Little moments, lovely memories 💗', // Gallery heading
    subheading: 'Tap any polaroid to look a little closer', // Helper line under heading
    ctaLabel: 'Read your birthday letter 💌', // Button leading to the birthday letter
    memories: [ // Add, remove, or reorder polaroid photo cards here
      {
        id: 1, // Unique card id
        src: '/images/memory-1.jpeg', // Photo path inside public/
        alt: 'Memory photo 1 placeholder', // Accessible description of photo
        caption: 'Add a favourite caption for memory #1 here. ✨', // Handwritten caption
        date: 'Memory #1', // Small label below caption
        rotation: -4, // Polaroid tilt angle in degrees
        sticker: '💗', // Decorative corner emoji sticker
        tapeColor: 'rgba(255, 198, 222, 0.85)', // Washi tape strip colour
        isPlaceholder: true, // Set false after replacing with your photo
      },
      {
        id: 2, // Unique card id
        src: '/images/memory-2.jpeg', // Photo path inside public/
        alt: 'Memory photo 2 placeholder', // Accessible description of photo
        caption: 'Add a sweet memory or inside joke for photo #2. 💕', // Handwritten caption
        date: 'Memory #2', // Small label below caption
        rotation: 3.5, // Polaroid tilt angle in degrees
        sticker: '⭐', // Decorative corner emoji sticker
        tapeColor: 'rgba(232, 215, 255, 0.85)', // Washi tape strip colour
        isPlaceholder: true, // Set false after replacing with your photo
      },
      {
        id: 3, // Unique card id
        src: '/images/memory-3.jpeg', // Photo path inside public/
        alt: 'Memory photo 3 placeholder', // Accessible description of photo
        caption: 'Share a happy moment that always makes you smile. 🌷', // Handwritten caption
        date: 'Memory #3', // Small label below caption
        rotation: -2.5, // Polaroid tilt angle in degrees
        sticker: '🎀', // Decorative corner emoji sticker
        tapeColor: 'rgba(255, 224, 199, 0.88)', // Washi tape strip colour
        isPlaceholder: true, // Set false after replacing with your photo
      },
      {
        id: 4, // Unique card id
        src: '/images/memory-4.jpeg', // Photo path inside public/
        alt: 'Memory photo 4 placeholder', // Accessible description of photo
        caption: 'Write a short note about this special moment. 💛', // Handwritten caption
        date: 'Memory #4', // Small label below caption
        rotation: 4.2, // Polaroid tilt angle in degrees
        sticker: '🌷', // Decorative corner emoji sticker
        tapeColor: 'rgba(255, 198, 222, 0.85)', // Washi tape strip colour
        isPlaceholder: true, // Set false after replacing with your photo
      },
      {
        id: 5, // Unique card id
        src: '/images/memory-5.jpeg', // Photo path inside public/
        alt: 'Memory photo 5 placeholder', // Accessible description of photo
        caption: 'Another favourite snapshot goes right here. 🌸', // Handwritten caption
        date: 'Memory #5', // Small label below caption
        rotation: -3.8, // Polaroid tilt angle in degrees
        sticker: '✨', // Decorative corner emoji sticker
        tapeColor: 'rgba(220, 240, 255, 0.85)', // Washi tape strip colour
        isPlaceholder: true, // Set false after replacing with your photo
      },
      {
        id: 6, // Unique card id
        src: '/images/memory-6.jpeg', // Photo path inside public/
        alt: 'Memory photo 6 placeholder', // Accessible description of photo
        caption: 'Save this spot for one more unforgettable memory. 🧸', // Handwritten caption
        date: 'Memory #6', // Small label below caption
        rotation: 2.2, // Polaroid tilt angle in degrees
        sticker: '🧸', // Decorative corner emoji sticker
        tapeColor: 'rgba(232, 215, 255, 0.85)', // Washi tape strip colour
        isPlaceholder: true, // Set false after replacing with your photo
      },
    ],
  },

  // Screen 6: The Birthday Letter
  letterScreen: {
    heading: 'A little letter for you 💌', // Heading above the envelope
    openPrompt: 'Tap the heart seal to open your letter', // Helper prompt under closed envelope
    ctaLabel: 'One more surprise 🎁', // Button below letter leading to the final message screen
    body: `Write your letter here.`, // Full letter text (keeps exact line breaks, paragraph breaks, and emojis)
  },

  // Screen 7 (after Letter): Final Message Screen
  finaleScreen: {
    heading: 'Keep smiling, birthday star! 💗', // Big closing heading
    message:
      'You deserve all the happiness in the world. May this year bring you beautiful memories, endless laughter and everything your heart wishes for.', // Supporting emotional message
    closing: 'Happy Birthday Once Again! 🎂❤️', // Handwritten closing line
    ctaLabel: 'Open your gift 🎁', // Button leading to the gift box & drone show
  },

  // Screen 8 (last screen): Gift Box → Full-Screen Drone Show
  giftScreen: {
    heading: "There's one more little surprise! 🎁", // Heading above the gift box
    tapPrompt: 'Tap the gift box to unwrap it ✨', // Prompt below the closed gift box
  },

  // Full-Screen Drone Show (plays after the gift box opens)
  droneShow: {
    photoSrc: '/images/drone-photo.jpeg', // Head-and-shoulders photo path inside public/
    name: 'NAME', // Name drawn in single-stroke drones under portrait ('' = no name)
    introLines: ['HAPPY', 'BIRTHDAY'], // Lines drawn in drones before the portrait
    afterMessage: 'KEEP SMILING', // Short message drawn in drones after the portrait ('' = skip)
  },

  // Optional Background Music (never autoplays)
  music: {
    useCustomAudioFile: false, // Set true after adding your MP3 at `src` below (false uses built-in music box)
    src: '/audio/birthday-song.mp3', // Audio file path inside public/
    title: 'Birthday Music Box', // Track title label
    subtitle: 'Soft lullaby', // Track subtitle label
  },
};
