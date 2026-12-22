# 3D Serre Che

Ski, snowboard or ride a snowmobile in Serre Chevalier. Pick a starting point in Explore. Follow the marked pistes and switch lines at junctions. Press **L** for the lift map and **E** at a station to take the lift instantly. Race through gates, go for a personal best or land a freestyle combo on the Luc Alphand descent.

Press **V** to identify the summits. Search for **Échaillon** to start above the terrace, coast down and press **E** to [order lunch](docs/serre/lunch.md). [Multiplayer](docs/serre/multiplayer.md) lets two riders explore together or race.

Pause to see your ski day. Turn on **Unvisited** in the lift map to find new pistes and lifts.

For a [24 km round trip](docs/serre/README.md#crossing-all-four-sectors), start at **Prorel 1**, press **L** and choose **Bachas**. The map numbers your connecting lifts in order. At the top of Bachas choose **Prorel 1** for the return.

## Play locally

Use Node.js 22.12+ and a WebGL 2 browser.

```sh
npm ci
npm run dev
```

Open [the game](http://127.0.0.1:5198/). Carve with ← and →, brake with ↓, tap Space to jump or hold to tuck. Tap Shift to switch stance or hold it through a turn to drift. On touch, drag to steer and pull down to brake.

Run `npm test` for the simulation and data checks. Run `npm run build -- --base=./` and `npm run preview` to play the [production build](http://127.0.0.1:4198/).

Based on [3D Snow](https://github.com/nbonamy/3d-snow) and [3D](https://github.com/nbonamy/3d). See [map credits](public/serre/credits.html) and [Luc Alphand terrain notes](tools/tour/README.md).

[Resort data, shared crossings and integration checks](docs/serre/README.md)
