import { configDefaults, defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  test: {
    exclude: [...configDefaults.exclude, 'e2e/**', '_work/**'],
    environment: 'jsdom',
    setupFiles: ['./tests/setup/user-access.mock.ts'],
    coverage: {
      include: ['app/**/*.{ts,tsx}'],
      reporter: ['text', 'json-summary', 'json'],
      reportOnFailure: true,
      exclude: ['node_modules', 'app/storage/client', '.next', 'tests', '**.config.**', 'middleware.ts', 'app/app'],
    },
  },
});
