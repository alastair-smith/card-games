import { defineConfig, devices, type Project } from '@playwright/test';
import { WINNER_CHOOSES_HAND_SIZE } from './src/types/games/yaniv';

// Longer games for other settings. They only run when named with --project,
// so a plain run and CI, which names its own, skip them
const OPT_IN_PROJECTS: Project[] = [
  {
    name: 'chromium-desktop-winner-chooses',
    testMatch: 'yaniv-simulation.spec.ts',
    use: { ...devices['Desktop Chrome'] },
    metadata: { handSize: WINNER_CHOOSES_HAND_SIZE },
  },
];

// Workers load this config again without the command line, so the main
// process passes the named projects on through the environment they inherit
const NAMED_OPT_IN_PROJECTS_ENV = 'E2E_NAMED_OPT_IN_PROJECTS';

process.env[NAMED_OPT_IN_PROJECTS_ENV] ??= OPT_IN_PROJECTS.filter((project) =>
  process.argv.some(
    (argument) => project.name !== undefined && argument.includes(project.name),
  ),
)
  .map((project) => project.name)
  .join(',');

const isNamedOnCommandLine = (project: Project) =>
  project.name !== undefined &&
  (process.env[NAMED_OPT_IN_PROJECTS_ENV] ?? '')
    .split(',')
    .includes(project.name);

export default defineConfig({
  testDir: './e2e',
  timeout: 10 * 60 * 1000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: 'http://localhost:3000',
    headless: true,
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'pnpm test:e2e:start-server',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      AUTH_SECRET:
        process.env.AUTH_SECRET ?? 'test-secret-at-least-32-characters-long!!',
      REDIS_CONNECTION_STRING:
        process.env.REDIS_CONNECTION_STRING ?? 'redis://localhost:6379',
      NODE_ENV: 'test',
      PORT: '3000',
    },
  },
  projects: [
    { name: 'chromium-desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'chromium-mobile', use: { ...devices['Pixel 7'] } },
    { name: 'firefox-desktop', use: { ...devices['Desktop Firefox'] } },
    {
      name: 'firefox-mobile',
      use: { browserName: 'firefox', viewport: { width: 393, height: 727 } },
    },
    ...OPT_IN_PROJECTS.filter(isNamedOnCommandLine),
  ],
});
