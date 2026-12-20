# Alpenglow

Ride Col d’Ambre from an exposed ridge through a rock chute, two spruce glades and a banked glacier. Each mode saves its own best result in this browser.

- **Freeride** rewards speed and flow. Link carves and close calls for speed. Cut through the gaps between trees or take the wide line. Stay left of the ice for more grip.
- **Freestyle** has nine big jumps. Aim between the flags, tuck on the approach and release just before the blue lip. Mix rotations and grabs to build a high score.
- **Race** has 14 gates. Each miss costs two seconds. Dodge trees and jump over logs and boulders.

## Play locally

Use Node.js 22.12 or newer.

```sh
npm ci
npm run dev
```

Open [the local preview](http://127.0.0.1:5193/) and choose **Drop in**.

`npm ci` installs the pinned [3D engine](https://github.com/nbonamy/3d) from GitHub. To test local engine edits, install dependencies in `../3d`, then run `npm run engine:local` here. Run `npm ci` again to restore the pinned version.

| Action                | Keyboard                                    | Touch                     |
| --------------------- | ------------------------------------------- | ------------------------- |
| Carve                 | ← → or A D                                  | Drag sideways             |
| Brake                 | ↓ or S                                      | Pull down                 |
| Jump                  | Tap Space to hop, hold to tuck              | Tap Jump or hold to tuck  |
| Spin                  | Tap ← or → in the air, or press Space again | Swipe sideways or tap 360 |
| Frontflip or backflip | Tap ↑ or ↓ in the air                       | Swipe up or down          |
| Grab in Freestyle     | Hold G or Shift                             | Hold Grab                 |

Tucking adds a little speed and widens your turns. Hold through a crest to stay low and soften the landing. Release just before the lip for extra air or on approach to clear a low obstacle. On open snow, release a long tuck to stand up and turn more sharply.

Start a trick once the board clears the snow by 50 cm. On touch, look for the Jump button to change to 360. Combine axes for a spinning flip. In Freestyle, tap again in the second half of a rotation to queue another. Finish rotating and release grabs before touchdown.

Use Esc to pause or resume, R to restart, M to toggle audio and H to hide or restore the HUD.

## Freestyle scoring

Gold shows the pending base score and multiplier. A clean landing banks the green points. A rough landing loses the pending score and breaks the chain.

| Move                    | Points                       |
| ----------------------- | ---------------------------- |
| Spin                    | 450 × full turns squared     |
| Flip                    | 600 × full flips squared     |
| Combined rotation       | 200 × turns × flips          |
| Grab longer than 0.12 s | 250 plus 200 per second held |
| Air with a trick        | 100 per second               |

Each different consecutive landing raises the multiplier by 0.25 up to 2×. Repeating the last combo pays half the base and restarts the chain. An empty jump earns nothing and a long one breaks the chain.

## Check the game

- `npm test` exercises physics, course lines, tricks, scoring and the finish.
- `npm run build` creates the production site in `dist/`.
- `npm run smoke` uses Playwright Chromium to play all three modes and capture desktop and phone screenshots in `.check/`. Install the browser with `npx playwright install chromium --only-shell` if needed.

The mountain panorama, tree atlas and material textures are original AI-generated artwork. The rider, terrain, track, powder, lighting and audio run locally.
