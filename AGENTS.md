# Engine ownership

- `3d` provides the generic 3D engine.
- `3d-snow` owns the shared ski physics and snow rendering, plus the Alpenglow game.
- `3d-serre-che` is a fork of `3d-snow`. It owns the resort maps, course data and Serre Che gameplay.

Implement and test shared ski engine changes in Snow first. Follow the [upstream sync procedure](docs/serre/README.md#sources-and-sync) to bring them into the fork. Pass resort inputs through course data and keep one implementation of each physics and rendering rule.

# Local development

Use the sibling `../3d` checkout when developing the game alongside the engine. Keep `@nbonamy/3d` pinned to GitHub in `package.json` and `package-lock.json`.

From the game root, install dependencies on first setup, then link the engine and start Vite.

```sh
npm --prefix ../3d ci
npm ci
npm run engine:local
npm run dev
```

- Check the active engine with `node -p "require.resolve('@nbonamy/3d')"`. In local mode the path ends in `/3d/engine/index.js` outside the game repository.
- Running `npm ci` in the game restores the GitHub pin. Run `npm run engine:local` again to resume local development. Restart Vite after switching.
- The override only changes `node_modules`. Keep `file:../3d` out of the saved dependency and lockfile.
