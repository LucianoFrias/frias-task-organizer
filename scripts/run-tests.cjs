const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const windows = process.platform === 'win32';
const venvPython = path.join(root, '.venv', windows ? 'Scripts' : 'bin', windows ? 'python.exe' : 'python');
const python = process.env.PYTHON || (fs.existsSync(venvPython) ? venvPython : (windows ? 'py' : 'python3'));
const pythonArgs = python === 'py' ? ['-3'] : [];

const suites = [
  ['Python', python, [...pythonArgs, '-m', 'unittest', 'discover', '-s', 'tests', '-v']],
  ['Date formatting', process.execPath, ['--test', 'tests/time_format.test.mjs']],
  ['Electron smoke check', process.execPath, ['tests/electron_smoke.cjs']]
];

let failed = false;
for (const [name, command, args] of suites) {
  console.log(`\n=== ${name} ===`);
  const result = spawnSync(command, args, { cwd: root, stdio: 'inherit' });
  if (result.error) console.error(`${name}: ${result.error.message}`);
  if (result.error || result.status !== 0) failed = true;
}

process.exitCode = failed ? 1 : 0;
