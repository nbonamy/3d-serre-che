# Alpenglow

Pick a ride, terrain, mode and weather, then select **Drop in**. Pause and select the slope name to set up a new run. Close the setup screen to keep your current run.

Ride in sunshine, dense fog or falling snow. Switch on **Night** for moonlight and a headlamp, alone or with fog or snow. Weather changes visibility. Records are separate for each ride, slope and mode, and shared across weather conditions.

- **Snowboard** links wide carves and throws powder off the loaded edge.
- **Skis** change edges faster. Lean into tight turns and reach across for a mute grab in the air.
- **Snowmobile** takes wider turns. Hold Space or Gas for throttle and ease off before a bend. Release at a lip for extra lift. Hold G or Hands off for a no-hander in Freestyle.

| Slope        | Distance | Pick your line                                                                                                 |
| ------------ | -------: | -------------------------------------------------------------------------------------------------------------- |
| Col d’Ambre  |  1,020 m | Link turns through the rock chute and spruce glades. Stay left of the glacier for grip.                        |
| Black Cape   |  2,400 m | Stay high on the fast spine or carve through the powder channels. Tuck over two rollers and pop off the third. |
| Silver Birch |  1,740 m | Weave between stands of birch and fir. Straighten out before the frozen lake.                                  |
| Echo Gorge   |  1,920 m | Cut around sandstone fins, bank high in the bowls and dive under three natural arches.                         |
| Bellfall     |  1,780 m | Choose a side under the lit bridges, then link roof jumps through the village.                                 |

Choose **World Tour** for real mountain descents. [Map credits](public/terrain.html) · [Terrain tools](tools/tour/README.md)

| Descent | Resort | Distance | Line |
| --- | --- | ---: | --- |
| Luc Alphand | Serre Chevalier, France | 4,298 m | Leave Grand Serre, follow Pylônes under the cable car and open up on the wide pitch to Chantemerle. |
| Cime Caron | Val Thorens, France | 3,530 m | Traverse the ridge under the panoramic tram, then dive into the black Combe de Caron bowl. |
| Matterhorn | Zermatt, Switzerland | 13,469 m | From Klein Matterhorn, sweep across the Theodul Glacier and turn through Furgg, Furi and Blatten to the village. |
| Streif | Kitzbühel, Austria | 3,228 m | Drop into the Mausefalle, thread the Brückenschuss and attack Hausbergkante above the finish grandstands. |
| Peak to Creek | Whistler, Canada | 5,724 m | From the exposed summit, cross the west ridge and run between forest walls to the Creekside gondola. |
| Corbet’s Couloir | Jackson Hole, USA | 4,509 m | Leave the tram, drop over the lip into Tensleep Bowl, then take the Expert Chutes and Gros Ventre to Teton Village. |
| Grand Hirafu | Niseko, Japan | 3,818 m | Face Mount Yōtei from Large, carve through Center and the birches on Super, then follow Family into Hirafu. |
| Homeward Bound | The Remarkables, New Zealand | 2,126 m | Traverse The Highway below the lookout, sweep around the headwall, then drop into the open bowl and finish at the shuttle. |

- **Freeride** rewards speed and flow. Link carves and close calls for speed.
- **Freestyle** rewards tricks. Aim between the flags, tuck on the approach and release just before the blue lip. Mix rotations and grabs to build a high score.
- **Race** runs through timed gates. Each miss costs two seconds. Dodge trees and jump over logs and boulders.

## Records and ghosts

Open **Records** to compare **Mine** (your saved runs in this browser) with **All-time** (each player's best). Choose **Ghost** beside a result to follow its trail on your next run. The gap shows how many metres you're ahead (+) or behind (−). Ghosts can't collide with you.

Beat your saved best and the finish screen lets you enter or replace your three initials (letters or digits). **Save record** keeps your named best on this device, even offline, and submits your initials, result and replay to the arcade when connected. **Skip** saves nothing. You can still save the run from **Save run & records** before starting your next ride.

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
| Half turn             | Press X in the air                          | Tap 180°                  |
| Frontflip or backflip | Tap ↑ or ↓ in the air                       | Swipe up or down          |
| Grab in Freestyle     | Hold G or Shift                             | Hold Grab                 |

Release the steering keys to keep your line. Turn the other way to straighten out. Read the yellow arrows ahead of each sharp turn. Cut across open snow to shorten a bend, or use the groomed trail to keep your speed. Steer back if you get stuck at the treeline or a cliff.

Hold **Shift** while steering to drift through a tight turn. The tail slides out and scrubs speed. Release Shift to settle back into a carve. In Freestyle, press Shift after takeoff for a grab.

In Freestyle, follow the blue markings to line up with a ramp.

Tucking adds a little speed and widens your turns. Hold through a crest to stay low and soften the landing. Release just before the lip for extra air or on approach to clear a low obstacle. On open snow, release a long tuck to stand up and turn more sharply.

Tricks open at 1.75 m above the snow and close just before landing. Hold a direction through takeoff to start one rotation when there’s enough time to land it. Combine axes for a spinning flip. In Freestyle, tap again in the second half of a rotation to queue another.

Land a **180°** or **540°** to ride backwards. Steering stays relative to the camera. Another half turn brings you back to forward riding. If a held direction starts a 360°, press X before halfway to stop at 180°. A backwards snowmobile coasts downhill with the throttle disengaged until you land facing forward.

Tap Space or the on-screen 360 button to spin. Hold it in the air to tuck immediately and cushion the landing. Release grabs before touchdown. Landing sideways costs speed.

Use Esc to pause or resume, R to restart, M to toggle audio and H to hide or restore the HUD.

## Freestyle scoring

Gold shows the pending base score and multiplier. A clean landing banks the green points. A rough landing loses the pending score and breaks the chain.

| Move                    | Points                       |
| ----------------------- | ---------------------------- |
| Spin                    | 450 × turns², including ½ turns |
| Flip                    | 600 × full flips squared     |
| Combined rotation       | 200 × turns × flips          |
| Grab longer than 0.12 s | 250 plus 200 per second held |
| Air with a trick        | 100 per second               |

Each different consecutive landing raises the multiplier by 0.25 up to 2×. Repeating the last combo pays half the base and restarts the chain. An empty jump earns nothing and a long one breaks the chain.

## Check the game

- `npm test` exercises physics, course lines, tricks, scoring and the finish.
- `npm run arcade:test` checks saving, retry, offline play, ghost replay and game selection in Chromium. It writes test runs to the local [arcade server](../3d-games-server/INTEGRATION.md) at `127.0.0.1:8787`. Start that server before testing records.
- `npm run build` creates the production site in `dist/`.
- `npm run smoke` uses Playwright Chromium to play all three modes and capture desktop and phone screenshots in `.check/`. Install the browser with `npx playwright install chromium --only-shell` if needed.

The original mountain panoramas, conifer atlas and material textures are AI-generated artwork. World Tour uses elevation data for the skyline and procedural winter birches at Niseko. The rider, terrain, track, powder, lighting and audio run locally.
