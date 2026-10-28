import { defineConfig } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const siteRoot = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  testDir: '.',
  testMatch: ['tests/**/*.spec.js'],
  use: {
    baseURL: 'http://127.0.0.1:4173'
  },
  webServer: {
    command: `npx http-server "${siteRoot}" -p 4173 -a 127.0.0.1 -s`,
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: true
  }
});
