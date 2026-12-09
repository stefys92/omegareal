# Multiplayer V154 — alpha

Run `npm install` and `npm start` in this directory (Node 20+). Default port 8080; set PORT for hosting. For HTTPS game clients expose the server through a TLS reverse proxy with WebSocket upgrades enabled (wss://). Enter that endpoint in the lobby or pass `?mpServer=wss%3A%2F%2Fyour-host` to the game. Do not expose an unsecured public test server.

Create a private room, share its eight-character code, and let the host start. A maximum of four players is enforced by the server. The game synchronizes player positions and heading only. World puzzles, inventory, objects and saved progress are not yet synchronized. Avatars are procedural placeholders, not final character models. VR lobby setup currently requires leaving immersive mode. No live deployment or cross-device validation has been completed.

Smoke test: connect four separate clients, reject the fifth, start from host, check remote motion, disconnect host and verify roster. Verify single-player saves are unchanged.
