# Ride together

Open **Multiplayer**, create a room and share the six-character code with a friend. They can open the same game site on their device, select **Multiplayer** and enter the code. Keep the game visible on both screens. The host chooses the equipment, conditions, mode and start, then starts the countdown. Both players can pause. The host resumes or returns the pair to the map.

In Explore, the blue marker shows the other skier. At the edge of the small map it points toward them. Press **L** for the complete map. Each player can set a route, teleport, take a lift, recover with **R** or stop at L’Échaillon for lunch without interrupting the other. The timed modes use Luc Alphand and share the finish board.

## Connection

The [room relay](../../tools/serre/rooms.js) lets two devices play together. The development and preview commands include it for local testing. A static copy without a relay uses a SharedWorker, so both windows need the same browser profile and origin with SharedWorker support.

`npm run rooms` starts the standalone relay using `ROOM_ORIGIN` and `PORT` from the environment. The browser checks the current page with HEAD for `X-Serre-Che-Rooms: local` before connecting to the same-origin WebSocket at `/serre-che-room`.

A room lives in memory. The host validates the guest’s inputs in the shared simulation, including proximity and ground contact for each lift. On a connection break, the game pauses and holds the seat for 20 seconds. Closing the host ends the room. No external account or game service is involved.

## Checks

`npm run multiplayer:test` launches two browser clients, checks both transports, rides Forêt independently, locates the partner on both maps, teleports one skier to Yret, orders lunch while the other skier continues, interrupts the connection, resumes and plays a night race on Luc Alphand. Run `node --test tests/{match,duel}.test.js tests/serre/{duel,rooms,relay}.test.js` for the simulations and relay.
