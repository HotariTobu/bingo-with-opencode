import { serve, type Server } from "bun";
import index from "./index.html";
import { websocket } from "./server/wsHandler";
import type { WSConnection } from "./server/types";
import { roomExists } from "./server/roomManager";

// サーバー参照用変数
let serverInstance: Server<WSConnection>;

const server = serve<WSConnection>({
  hostname: "0.0.0.0",
  port: 3000,
  routes: {
    // API: ルームの存在確認
    "/api/room/:roomId": {
      GET: (req: Request & { params: { roomId: string } }) => {
        const { roomId } = req.params;
        return Response.json({
          exists: roomExists(roomId),
        });
      },
    },
    
    // Serve index.html for all unmatched routes (SPA routing)
    "/*": index,
  },
  
  // WebSocket upgradeをfetchで処理
  fetch(req) {
    const url = new URL(req.url);
    
    if (url.pathname === "/ws") {
      const upgraded = serverInstance.upgrade(req, {
        data: {
          ws: null as unknown as WebSocket,
          roomId: null,
          sessionId: null,
          role: null,
        } satisfies WSConnection,
      });
      
      if (upgraded) {
        return undefined;
      }
      return new Response("WebSocket upgrade failed", { status: 400 });
    }
    
    // 他のルートはroutesで処理
    return undefined;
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

serverInstance = server;

console.log(`🎉 Bingo Party server running at ${server.url}`);
console.log(`📡 WebSocket endpoint: ws://${server.url.host}/ws`);
