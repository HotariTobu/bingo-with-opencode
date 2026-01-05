import { serve } from "bun";
import index from "./index.html";
import { websocket } from "./server/wsHandler";
import type { WSConnection } from "./server/types";

const server = serve<WSConnection>({
  routes: {
    // Serve index.html for all unmatched routes (SPA routing)
    "/*": index,

    // WebSocket endpoint
    "/ws": {
      async GET(req: Request) {
        const upgraded = server.upgrade(req, {
          data: {
            ws: null as unknown as WebSocket,
            roomId: null,
            sessionId: null,
            role: null,
          } satisfies WSConnection,
        });
        
        if (!upgraded) {
          return new Response("WebSocket upgrade failed", { status: 400 });
        }
        
        return undefined;
      },
    },

    // API: ルームの存在確認
    "/api/room/:roomId": {
      async GET(req: Request & { params: { roomId: string } }) {
        const { roomId } = req.params;
        const { roomExists } = await import("./server/roomManager");
        
        return Response.json({
          exists: roomExists(roomId),
        });
      },
    },
  },

  // WebSocket handlers
  websocket,

  development: process.env.NODE_ENV !== "production" && {
    // Enable browser hot reloading in development
    hmr: true,

    // Echo console logs from the browser to the server
    console: true,
  },
});

console.log(`🎉 Bingo Party server running at ${server.url}`);
console.log(`📡 WebSocket endpoint: ws://${server.url.host}/ws`);
