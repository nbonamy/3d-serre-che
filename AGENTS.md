# Engine ownership

- `@nbonamy/3d` provides the generic renderer.
- `@nbonamy/3d-engine-snow` owns the shared ski physics, rider models and animation, snow surfaces, spray, weather, follow camera and ride sounds. Request changes from the snow engine maintainer and consume its public `.js` exports.
- Serre Che owns its terrain data, piste network, lift interactions, scenery, crowd, navigation, Passport, multiplayer and game rules. Keep course inputs here. The game controls boarding, scoring and timing in `src/run.js` and assembles the resort scene in `src/view.js`.

Serre Che tracks `origin/main`. Both games consume the snow package directly. Keep shared ski rules and their unit tests in the snow package. Test the resort courses, game rules, integration and browser flows here.

# Local development

Keep `@nbonamy/3d` and `@nbonamy/3d-engine-snow` pinned to full GitHub commit hashes over HTTPS in `package.json` and `package-lock.json`. From the game root, install and run the game with the pinned engines.

```sh
npm ci
npm run dev
```

- To develop against local checkouts of `../3d` and `../3d-engine-snow`, run `npm run engine:local` after installing. This changes only `node_modules`. Run `npm ci` to restore both pins. Restart Vite after switching.
- Inspect the active paths with `node -p "require.resolve('@nbonamy/3d')"` and `node -p "require.resolve('@nbonamy/3d-engine-snow/run.js')"`.
- Compare the `snow-engine` meta tag in production builds to verify the shared runtime. See the [integration checks](docs/serre/README.md#commands).
