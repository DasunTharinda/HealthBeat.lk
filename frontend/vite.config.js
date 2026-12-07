import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const backendEnvFile = new URL('../backend/.env', import.meta.url);
const backendEnv = existsSync(backendEnvFile)
  ? parseEnv(readFileSync(backendEnvFile, 'utf8'))
  : {};
const backendPort = Number(process.env.PORT ?? backendEnv.PORT ?? '5000');

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: { '/api': `http://127.0.0.1:${backendPort}` }
  }
});
