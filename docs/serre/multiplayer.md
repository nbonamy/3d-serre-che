# Ride together

Open **Multiplayer** and create a room. Enter its six-character code in a second window on the same game host. Keep both windows visible. The host chooses the equipment, conditions, mode and start, then starts the countdown. Both players can pause. The host resumes or returns the pair to the map.

In Explore, the blue marker shows the other skier. At the edge of the small map it points toward them. Press **L** for the complete map. Each player can set a route, teleport, take a lift, recover with **R** or stop at L’Échaillon for lunch without interrupting the other. The timed modes use Luc Alphand and share the finish board.

## Connection

The development and preview commands bind to loopback. Both include the [room relay](../../tools/serre/rooms.js). A browser checks the current page with HEAD when a player creates or joins a room. The local relay answers with `X-Serre-Che-Rooms: local` and accepts a same-origin WebSocket on `/serre-che-room`. A static copy uses a SharedWorker instead, so the two windows need the same browser profile and origin with SharedWorker support.

A room lives in memory. The host validates the guest’s inputs in the shared simulation, including proximity and ground contact for each lift. On a connection break, the game pauses and holds the seat for 20 seconds. Closing the host ends the room. No external account or game service is involved.

## Checks

`npm run multiplayer:test` launches two browser clients, checks both transports, rides Forêt independently, locates the partner on both maps, teleports one skier to Yret, orders lunch while the other skier continues, interrupts the connection, resumes and plays a night race on Luc Alphand. Run `node --test tests/{match,duel}.test.js tests/serre/{duel,rooms}.test.js` for the simulations and relay.
