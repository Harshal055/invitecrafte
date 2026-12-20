import "dotenv/config";
import app from "./app.js";
import { connectDatabase, persistentStorageRequired } from "./config/db.js";
import { hydrateFromMongoIfConnected } from "./services/dataService.js";
import { imageKitConfigured } from "./services/mediaService.js";

const PORT = process.env.PORT || 8081;
const HOST = "0.0.0.0";

async function start() {
  if (persistentStorageRequired() && !imageKitConfigured()) {
    throw new Error(
      "[InviteCraft Media] IMAGEKIT_URL_ENDPOINT, IMAGEKIT_PUBLIC_KEY and IMAGEKIT_PRIVATE_KEY are required in production. Photos saved to the server disk are lost on every deploy."
    );
  }
  await connectDatabase();
  await hydrateFromMongoIfConnected();
  app.listen(PORT, HOST, () => {
    console.log(`InviteCraft API running on http://localhost:${PORT} (LAN accessible)`);
    console.log(`Health check: http://localhost:${PORT}/api/health`);
  });
}

start().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
