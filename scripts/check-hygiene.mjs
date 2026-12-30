// S15 hygiene: saved sessions – static check
// Usage: node scripts/check-hygiene.mjs [files...]
// Node 22+, no dependencies: only node:fs and node:path.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// In pieces, so the script does not contain the whole demo password
const DEMO_PASSWORD = ['Playwright', '2026!'].join('');
const PASSWORD_ALLOWED_IN = ['tests/auth/cont-demo.ts', 'tests/tema/'];

const ROOT_FILES = [
  'global-setup.ts',
  'global-teardown.ts',
  'playwright.config.ts',
  'playwright.global.config.ts',
];
const EXTENSIONS = ['.ts', '.json'];

const passwordAllowed = (_line, file) =>
  PASSWORD_ALLOWED_IN.some((filePath) => file.startsWith(filePath));
// fs.rmSync(..., { force: true }) deletes a file, it does not force a click
const deletesFile = (line) => line.includes('rmSync(');

// find: the text searched; show: what we print; allowed: the exception
const EVERYWHERE = [
  { find: 'waitForTimeout', reason: 'fixed pause' },
  { find: 'force: true', reason: 'forced action',
    allowed: deletesFile },
  { find: 'page.pause', reason: 'forgotten debug pause' },
  { find: 'test.only', reason: 'runs a single test' },
  { find: DEMO_PASSWORD, show: 'demo password',
    reason: 'written literally, use DEMO_ACCOUNT',
    allowed: passwordAllowed },
];
const SUITE_A = [
  { find: '.login(', reason: 'login in a test: the suite starts logged in' },
  { find: 'TrackerLoginPage',
    reason: 'Suite A does not go through the login page' },
  { find: "from '@playwright/test'",
    reason: 'import test and expect from ../fixtures/auth' },
];
const CLASS_RULES = [
  { find: 'expect(', reason: 'assertion in the page class' },
  { find: 'test(', reason: 'test defined in the page class' },
];

const normalize = (filePath) =>
  filePath.replaceAll('\\', '/').replace(/^\.\//, '');
const isSuiteA = (f) =>
  f.startsWith('tests/task-tracker/') && f.endsWith('.spec.ts');
const isClass = (f) => f.startsWith('tests/pages/');
const isSetup = (f) =>
  /^tests\/(auth|saucedemo)\/.*\.setup\.ts$/.test(f);

function listFiles(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const filePath = join(dir, entry.name);
    return entry.isDirectory() ? listFiles(filePath) : [filePath];
  });
}

function defaults() {
  const fromTests = listFiles('tests')
    .filter((f) => EXTENSIONS.some((e) => f.endsWith(e)));
  const fromRoot = ROOT_FILES.filter((f) => existsSync(f));
  return [...fromTests, ...fromRoot].map(normalize);
}

function rulesFor(file) {
  return [
    ...EVERYWHERE,
    ...(isSuiteA(file) ? SUITE_A : []),
    ...(isClass(file) ? CLASS_RULES : []),
  ];
}

let problems = 0;
function report(where, what, reason) {
  problems++;
  console.log(`✗ ${where}`);
  console.log(`  ${what} – ${reason}`);
}

const args = process.argv.slice(2).map(normalize);
const files = args.length > 0 ? args : defaults();

for (const file of files) {
  if (!existsSync(file)) {
    report(file, 'file', 'does not exist');
    continue;
  }
  const text = readFileSync(file, 'utf8');
  text.split(/\r?\n/).forEach((line, i) => {
    for (const rule of rulesFor(file)) {
      if (!line.includes(rule.find)) continue;
      if (rule.allowed?.(line, file)) continue;
      const what = rule.show ?? rule.find;
      report(`${file}:${i + 1}`, what, rule.reason);
    }
  });
  // A setup that does not save the state leaves the tests without a session
  if (isSetup(file) && !/storageState\(\{\s*path/.test(text)) {
    report(file, 'storageState({ path', 'the setup does not save');
  }
}

const gitignore = existsSync('.gitignore')
  ? readFileSync('.gitignore', 'utf8')
  : '';
if (!gitignore.includes('playwright/.auth')) {
  report('.gitignore', 'playwright/.auth', 'state files '
    + 'would end up in Git');
}

if (problems > 0) {
  const text = problems === 1 ? 'problem found' : 'problems found';
  console.log(`\n${problems} ${text}.`);
  process.exit(1);
}
console.log(`✓ Hygiene OK: ${files.length} files checked.`);
