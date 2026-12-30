// global-teardown.ts
import fs from 'node:fs';
import { GLOBAL_FILE } from './tests/auth/fisiere';

export default async function globalTeardown() {
  fs.rmSync(GLOBAL_FILE, { force: true });
}
