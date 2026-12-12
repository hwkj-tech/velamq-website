# WebSocket load testing

Use a local echo server to measure message round trips on persistent native WebSocket connections. Track active clients, successful replies and latency.

## Choose the protocol

Select WebSocket for an application that sends text and waits for a reply over `ws://` or `wss://`. To test an MQTT broker over WebSocket, select MQTT and set Transport to `MQTT over WebSocket` or `MQTT over WSS`. The two options use different application message formats.

## Start a local echo server

`ws://127.0.0.1:9001/echo` is an example URL. Bench does not start a server there. If you have an echo service, use its URL and skip this step. Otherwise, use Node.js and npm on the Bench host to install `ws` in an empty directory.

```sh
npm install ws
```

Save this code as `echo.cjs` in the same directory.

```js
const WebSocketServer = require('ws').Server
const server = new WebSocketServer({
  host: '127.0.0.1',
  port: 9001,
  path: '/echo'
})
server.on('connection', socket => {
  socket.on('message', data => socket.send(data.toString()))
})
```

Run `node echo.cjs` in that directory and leave the terminal open. The server listens only on the loopback address and echoes incoming text.

## Configure and run the test

1. Open Workbench and select WebSocket. Enter `ws://127.0.0.1:9001/echo` as the Request URL.
2. Enter `ping` in Message and set Timeout to `2000` ms. Here `ping` is an ordinary text message.
3. In Load profile, set Concurrent users to 2 and Duration to 10 seconds. Select Total rate and Flat, then set Target rate to 5 msg/s.
4. Click Start test. Watch active clients, successful replies and errors during the run. After the test, press `Ctrl+C` in the echo server terminal to stop it.

Expect two active clients during the test, about 50 successful replies in 10 seconds and zero errors. Clients close their connections at shutdown, so the final sample may show zero active clients.

## What counts as a round trip

- Each user reuses one connection. The first round trip includes the handshake. After sending a message, the user waits for the next text or binary message before sending again.
- Any data message counts as a successful reply. Bench does not compare the contents. WebSocket Ping and Pong control frames do not count. An unsolicited server push can count as a reply.
- Timeout defaults to 5000 ms and accepts 1–300000 ms. After a timeout or connection failure, the client reconnects on its next attempt.
- Target rate controls how often clients send messages. With Per client, each of the two users in this example targets 5 msg/s, for a total of 10 msg/s. Reply times can limit the actual rate.

## Use your own service

Bench sends the fields in Headers during the handshake. Add `Authorization` or `Origin` if your service requires them. Use test credentials because run history may include headers and message contents. The client manages fields such as `Host`, `Connection`, `Upgrade`, `Sec-WebSocket-Key` and `Sec-WebSocket-Version`. Outbound messages are UTF-8 text up to 1 MiB.

## Troubleshooting

- Handshake fails. Check the port and path, verify that the proxy allows WebSocket upgrades and review handshake credentials. For `wss://`, check the hostname and the certificate chain trusted by the system.
- The connection opens but exchanges time out. Confirm that the service replies to the text you sent. Some services require a particular JSON format. A push-only service may send no direct reply.
- You need to verify application results. Check message IDs and contents in server logs. The successful reply count only confirms receipt of data.
