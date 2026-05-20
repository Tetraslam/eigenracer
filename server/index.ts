import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';
import { LobbyServer } from './lobby';

const PORT = Number(process.env.LOBBY_PORT ?? 3847);
const lobbyServer = new LobbyServer();

const httpServer = createServer((_req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Eigenracer lobby server\n');
});

const wss = new WebSocketServer({ server: httpServer });

wss.on('connection', (ws) => {
  lobbyServer.handleConnection(ws);
});

httpServer.listen(PORT, () => {
  console.log(`Eigenracer lobby server listening on :${PORT}`);
});
