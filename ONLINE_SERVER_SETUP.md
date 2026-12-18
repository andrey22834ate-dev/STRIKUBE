# STRIKUBE online server

STRIKUBE now uses a central WebSocket relay instead of direct player-to-player WebRTC connections.

## Deploy on Render

1. Open the Render Dashboard and choose **New → Blueprint**.
2. Connect the GitHub repository `andrey22834ate-dev/STRIKUBE`.
3. Select the branch `online/render-websocket`.
4. Render reads `render.yaml` and creates the free service `strikube-online-raiberx` in Frankfurt.
5. Wait for the first deployment to finish. The health endpoint should return JSON at:
   `https://strikube-online-raiberx.onrender.com/health`

The game is configured to connect to:
`wss://strikube-online-raiberx.onrender.com`

If Render assigns a different `onrender.com` hostname, update `ONLINE_WS_URL` near the multiplayer code in `index.html` to that hostname with the `wss://` scheme.

## Free-tier notes

Render's free web services can spin down after 15 minutes without inbound traffic. The next connection may need about a minute to wake the server. Active games send WebSocket heartbeat messages to keep the service active. Free instance hours and outbound bandwidth are limited by the Render workspace plan.

This is a lightweight two-player relay. One player's client remains the game simulation host; the Render service forwards messages between players. It does not use local-network discovery or direct P2P connections.
