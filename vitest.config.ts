import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    // The engine reads the hour of the day; the baseline was taken in this zone.
    env: { TZ: 'Asia/Shanghai' },
    testTimeout: 30_000,
    // Three workers leave the machine room for what else it runs.
    maxWorkers: 3,
  },
});
