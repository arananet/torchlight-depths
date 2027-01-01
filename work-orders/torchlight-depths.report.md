# Builder report

Based on the prompt shared by https://x.com/loktar00. Prepared by the developer and delivered by tools/anvil_station.py.

- `src/level.js`: R5, S2. `src/sim.js`: R6 to R9, S3. `src/pilot.js`: R10, S1, S6.
- `src/view.js`, `src/art.js`: R2 to R4, S8. `src/main.js`, `src/page.html`: R11 to R13, S4, S5, S7. `src/sound.js`: R14.
- Verify: `npm ci && npm run check`. It compares the page with a fresh build, then runs the rules and the browser tests.

Open: nobody has listened to the sound in this environment. Frame rate was measured on a software renderer only, never on a real graphics card.
