// WebSocket connection manager
// In production, this would manage the real WebSocket connection to the backend.
// Currently, mock data is used via hooks/useWebSocket.ts

import type { ClientMessage } from '../types/messages';

let ws: WebSocket | null = null;

export function connectWebSocket(gameId: string): WebSocket {
  ws = new WebSocket(`ws://localhost:8000/ws/game/${gameId}`);
  return ws;
}

export function sendMessage(message: ClientMessage) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(message));
  }
}

export function disconnectWebSocket() {
  if (ws) {
    ws.close();
    ws = null;
  }
}
