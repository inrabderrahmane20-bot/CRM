import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['packages/**/*.test.ts', 'tests/**/*.test.ts'],
    exclude: ['node_modules', '.next', 'app', 'components', 'lib', 'hooks', 'public'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['packages/*/src/**/*.ts'],
      exclude: ['packages/*/src/**/*.test.ts', 'packages/*/src/index.ts'],
    },
  },
  resolve: {
    alias: {
      '@crm/core': path.resolve(__dirname, 'packages/core/src'),
      '@crm/core/*': path.resolve(__dirname, 'packages/core/src/*'),
      '@crm/database': path.resolve(__dirname, 'packages/database/src'),
      '@crm/database/*': path.resolve(__dirname, 'packages/database/src/*'),
      '@crm/auth': path.resolve(__dirname, 'packages/auth/src'),
      '@crm/auth/*': path.resolve(__dirname, 'packages/auth/src/*'),
      '@crm/crm': path.resolve(__dirname, 'packages/crm/src'),
      '@crm/crm/*': path.resolve(__dirname, 'packages/crm/src/*'),
      '@/*': path.resolve(__dirname, './*'),
    },
  },
});
