import { defineConfig } from '@playwright/test';
import chromiumBinary, { inflate, setupLambdaEnvironment } from '@sparticuz/chromium';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const packageBuild = dirname(fileURLToPath(import.meta.resolve('@sparticuz/chromium')));
const bundledLibs = join(tmpdir(), 'al2023', 'lib');
await inflate(join(packageBuild, '../bin/al2023.tar.br'));
setupLambdaEnvironment(bundledLibs);
const executablePath = await chromiumBinary.executablePath();

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  expect: { timeout: 5_000 },
  fullyParallel: false,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    headless: true,
    launchOptions: { executablePath, args: chromiumBinary.args },
    trace: 'retain-on-failure'
  },
  webServer: {
    command: 'python3 -m http.server 4173 --bind 127.0.0.1',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 15_000
  }
});
