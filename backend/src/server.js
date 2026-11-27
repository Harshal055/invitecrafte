import "dotenv/config";
import app from "./app.js";
import { connectDatabase } from "./config/db.js";

const PORT = process.env.PORT || 8081;
const HOST = "0.0.0.0";

async function start() {
  await connectDatabase();
  app.listen(PORT, HOST, () => {
    console.log(`InviteCraft API running on http://localhost:${PORT} (LAN accessible)`);
    console.log(`Health check: http://localhost:${PORT}/api/health`);
  });
}

start();
