import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

console.log('--------------------------------------------------');
console.log('🚀 Starting RadarDesk Fullstack Environment');
console.log('  • Backend API (SMTP, SSO, MySQL): http://127.0.0.1:3001');
console.log('  • Frontend Vite App:             http://localhost:8080');
console.log('--------------------------------------------------');

const isWin = process.platform === 'win32';
const npxCmd = isWin ? 'npx.cmd' : 'npx';

const server = spawn('node', ['server/index.js'], {
  cwd: rootDir,
  stdio: 'inherit',
  shell: isWin,
});

const vite = spawn(npxCmd, ['vite'], {
  cwd: rootDir,
  stdio: 'inherit',
  shell: isWin,
});

const cleanup = () => {
  try { server.kill(); } catch (e) {}
  try { vite.kill(); } catch (e) {}
  process.exit();
};

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
process.on('exit', cleanup);

