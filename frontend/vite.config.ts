import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Port 4200 with strictPort: the backend CORS allow-list names http://localhost:4200
// (ADR-009), so the dev server must fail rather than move to another port.
export default defineConfig({
  plugins: [react()],
  server: { port: 4200, strictPort: true },
  preview: { strictPort: true },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    restoreMocks: true
  }
});
