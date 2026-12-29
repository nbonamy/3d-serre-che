# 3D Serre Che

Ski or snowboard in Serre Chevalier. **Explore** lets you roam all four sectors for as long as you like. Press **E** at a station to take the lift instantly. **Freeride** times a single 4.3 km descent to Chantemerle via Luc Alphand. Choose **Race** for gates or **Freestyle** for tricks.

In **Explore**, follow other skiers through a junction, pass a snowboarder or catch a ski lesson on the nursery slopes. Start at **Serre Chevalier** and follow Eftanis onto Draye to see riders split toward Forêt and lower Draye. They give you space and cannot knock you over.

For the [Vallon des Corneilles](docs/serre/README.md#vallon-des-corneilles), search for **Corneilles** and start at **Cucumelle** or **Vallons**. Press **E** at the chair exit to hike to the summit. Follow the ski tracks and gold dashes through the powder to **Rochamout**, then ski down to **Bachas**.

Open **Passport** or press **B** in Explore to see your badges, check which pistes and lifts you have left and find clues. Look out for four surprise riders, a secret place in each sector and 100 hidden stars. Ski through gold stars and jump through blue ones. Try a clean run through the twelve alternating gates at **Stade Aravet**.

For **Side hits**, follow ski tracks out past the poles and carve back over a powder bump. Carry some speed and you’ll get a little air automatically. Land back on the piste at all 16 spots to earn the badge.

Press **C** while riding to cycle through **Follow**, **Wide** and **First person**. You can also choose **Camera** in Pause (**P** or **Esc**). The game remembers your view on this browser.

In Explore, press **F** for **Photo mode**, **X** to switch between selfie and scenery, and **Space** to take a photo. Press **F** again to return to your riding view. Your passport and album stay in this browser between rides. Download favourite photos from **Passport → Photos**.

For **Double take**, photograph the fallen skiers at Clot Gauthier and Grand Alpe from within 35 m. Start at [Clot Gauthier](https://serre-che.bonamy.fr/?start=villeneuve-clot-gauthier), take the red run on the left, then keep right at the fork. Follow the skier in navy at about 70 km/h.

Open the resort map with **L** or the upper-left button. Zoom with the wheel, pinch or **+** and **−**. Drag to pan and press **0** to see the whole resort.

- **Route** sets directions to a lift base, piste start or L’Échaillon. Follow the white line on the minimap.
- **Teleport** moves you to a lift top, a point on a marked piste or the restaurant terrace. Your ski day continues. Press **R** to return to your last start.

Press **V** in clear weather for the [mountain panorama](docs/serre/skyline.md). Drag to look around, select a summit to centre it and use the wheel or pinch to zoom. Try looking north from **Plan de l’Aravet**.

Search for **Échaillon** to start above the terrace, coast down and press **E** to [order lunch](docs/serre/lunch.md). [Multiplayer](docs/serre/multiplayer.md) lets two riders explore together or race.

Pause to see your ski day. Turn on **Unvisited** in the map to find new pistes and lifts.

For a [24 km round trip](docs/serre/README.md#crossing-all-four-sectors), start at **Prorel 1**, press **L** and choose **Bachas**. The map numbers your connecting lifts in order. At the top of Bachas choose **Prorel 1** for the return.

## Play locally

Use Node.js 22.12+ and a browser with WebGL 2. HDR uses WebGPU when available and falls back to WebGL 2 automatically. Add `?webgl2` to force WebGL 2 or `?basic` for lighter graphics.

```sh
npm ci
npm run dev
```

Open [the game](http://127.0.0.1:5198/). Carve with ← and →, brake with ↓, tap Space to jump or hold to tuck. Hold ↑ or W just before touchdown to land in a tuck. Tap Shift to switch stance or hold it through a turn to drift. On touch, drag to steer and pull down to brake.

In **Freestyle**, hold Shift on the approach to grab as soon as you're high enough. Release it before landing. A clean hop without a trick earns no points but keeps your combo if you land within one second. Longer jumps without a trick and bad landings break the combo.

Run `npm test` for the simulation and data checks. Run `npm run build -- --base=./` and `npm run preview` to play the [production build](http://127.0.0.1:4198/).

The [resort data](src/area.js) runs on [Snow Sim](https://github.com/nbonamy/3d-snow-sim), the [3D renderer](https://github.com/nbonamy/3d) and the [shared snow engine](docs/serre/README.md#shared-snow-engine). See [map credits](public/serre/credits.html) and [Luc Alphand terrain notes](tools/tour/README.md).

[Resort data, shared crossings and integration checks](docs/serre/README.md)
