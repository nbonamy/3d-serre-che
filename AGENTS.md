# Serre Che

This repo owns Serre Chevalier content and integration. Keep changes on the current branch. Never publish a local simulator dependency.

Delegate every engine issue to the **3D Snow Sim** owner. Include a reproducible resort case and the expected behaviour. That owner coordinates any lower-level changes with the snow engine or renderer maintainer. Keep engine implementations and their unit tests in the owning packages. Verify the fix here on a real Serre Che route.

- `src/area.js` defines the resort, map, activities and Passport. `src/resort.js` adds the scenery builders and the restaurant camera. `src/serre/sectors/` holds the four scenery kits and `public/serre/` holds the offline world. Preserve stable IDs, including `serre-che` for storage and rooms.
- `@nbonamy/3d-snow-sim` owns the resort game, navigation, crowd, challenges, badges, screens, records and multiplayer.
- `@nbonamy/3d-engine-snow` owns the ski physics, models, riding input, camera, surfaces, spray, weather and sounds.
- `@nbonamy/3d` owns the generic renderer.

## Local development

Keep the simulator at `../3d-snow-sim`. `npm ci` installs a packed copy of its current files. Keep the two lower engines pinned to full GitHub hashes over HTTPS in both manifests. Run `npm run dev` on 5198 or `npm run build -- --base=./` followed by `npm run preview` on 4198.

Use `npm run engine:local` after installing to link all three siblings for live development. For linked development install the simulator's own dev dependencies in that repo. Leave other owners' checkouts untouched. Restart Vite after switching. `npm ci` restores packed installs.

Run `npm test`, `npm run validate -- --full` and the [browser checks](docs/serre/README.md#commands). Node tools that read resort-specific simulator modules import `src/setup.js` first. Browser pages use `startGame` and `openBackup` instead. Mock analytics and block other external requests in tests. Never put deployment details in tracked files.
