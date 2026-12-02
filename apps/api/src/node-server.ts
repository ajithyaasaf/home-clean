import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { serve } from '@hono/node-server';
import { createApp } from './index.ts';

const candidateEnvFiles = [
  resolve(process.cwd(), '.env'),
  resolve(process.cwd(), '../../.env'),
  resolve(import.meta.dirname, '../../../.env'),
  resolve(import.meta.dirname, '../../.env'),
];

for (const envPath of candidateEnvFiles) {
  if (existsSync(envPath)) {
    try {
      process.loadEnvFile(envPath);
      break;
    } catch {
      // ignore
    }
  }
}

const port = Number(process.env.PORT ?? 8787);
const app = createApp();

serve({ fetch: app.fetch, port }, (info) => {
  const storageMode = process.env.DATABASE_URL ? 'Neon Postgres' : 'In-Memory';
  const mapsMode = process.env.GOOGLE_MAPS_API_KEY ? 'Google Maps Live' : 'Haversine Fallback';
  console.log(`Home-Clean API listening on http://localhost:${info.port} [${storageMode} | ${mapsMode}]`);
});
