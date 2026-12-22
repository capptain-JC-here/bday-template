# Birthday Surprise Website

An interactive, mobile-first birthday surprise website built with React, Vite, Tailwind CSS v4, Framer Motion, and Lucide React. Features a consistent kawaii teddy mascot, 8 story screens (PIN lock, playful question, interactive welcome balloons & confetti, tappable birthday cake, polaroid memory corner, unfolding handwritten letter, finale message, and gift box opening into a full-screen drone light show).

## Run Locally

```powershell
npm.cmd install   # only if node_modules is missing
npm.cmd run dev
```

*(If PowerShell allows `.ps1` scripts, `npm run dev` works too.)*

## How to make a new one

All person-specific content lives in **one file**: [`src/config/birthday.js`](src/config/birthday.js).

1. **Copy the template:**
   Duplicate this folder (without `node_modules/` or `dist/`) and give it a new name for the birthday person.
2. **Replace the photos in `public/images/`:**
   - Replace `memory-1.jpeg` through `memory-6.jpeg` with your photos (or add/remove entries and update paths in `memoryScreen.memories`).
   - Replace `drone-photo.jpeg` with a well-lit head-and-shoulders photo of the birthday person on a plain background.
   - Replace `gift-surprise.svg` if you want a custom gift reveal image.
   - *(Optional)* Drop a legally usable MP3 at `public/audio/birthday-song.mp3` and set `music.useCustomAudioFile = true` in `src/config/birthday.js`.
3. **Edit `src/config/birthday.js`** (every field has a short comment beside it):
   - `pageTitle` — browser tab title (automatically injected into `index.html`).
   - `recipientName` & `senderName` — birthday person's name and your sign-off name.
   - `birthdayDate` & `shortDate` — date shown on the welcome badge and Screen 1 top-left pill.
   - `pin` & `pinScreen.hint` — 4-digit unlock PIN and its optional hint.
   - `memoryScreen.memories` — photo file paths, alt text, handwritten captions, stickers, tilts, and `isPlaceholder: false`.
   - `letterScreen.body` — full letter message and sign-off (line breaks & emojis are preserved).
   - `finaleScreen` — closing heading, message, and button text.
   - `droneShow` — drone portrait photo path, drone name text (`''` for no name), intro lines, and closing message (`''` to skip).
4. **Install dependencies and run locally:**
   ```bash
   npm install
   npm run dev
   ```
   *(On Windows PowerShell, use `npm.cmd install` and `npm.cmd run dev` if `.ps1` scripts are restricted.)*
   Click through all 8 screens (including the final drone show) to check your photos, captions, PIN, and letter.
5. **Lint, build, and deploy:**
   ```bash
   npm run lint
   npm run build
   ```
   Then deploy the built `dist/` folder (or connect your copied repo) to any static host such as Vercel, Netlify, or GitHub Pages.
