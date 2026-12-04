import 'dotenv/config';
import { connectDatabase } from './config/db.ts';
import { createBackendApp } from './app.ts';

const PORT = Number(process.env.BACKEND_PORT) || 5000;

async function startStandaloneBackend() {
  await connectDatabase();
  const app = createBackendApp();

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[CareerConnect Backend] REST API server running on http://localhost:${PORT}`);
  });
}

startStandaloneBackend().catch((err) => {
  console.error('[CareerConnect Backend] Failed to start:', err);
  process.exit(1);
});
