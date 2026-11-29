import "dotenv/config";
import { createServer } from "http";
import { Server } from "socket.io";
import { app } from "./app.js";
import { CORS_ORIGIN } from "./lib/config.js";

const port = Number(process.env.PORT || 4000);
const httpServer = createServer(app);
new Server(httpServer, { cors: { origin: CORS_ORIGIN, credentials: true } });

httpServer.listen(port, () => console.log(`ProjectProof API listening on http://localhost:${port}`));
