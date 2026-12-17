import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import { servidorDaAstra } from './servidor/api.ts';

export default defineConfig(({ mode }) => ({
  // ASTRA_ENDPOINT fica só no servidor: sem o prefixo VITE_, ele nunca entra no código do navegador.
  plugins: [react(), servidorDaAstra(loadEnv(mode, process.cwd(), 'ASTRA_').ASTRA_ENDPOINT)],
}));
