import { Client } from 'ssh2';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const config = {
  host: '37.187.145.127',
  port: 22,
  username: 'radardesk-ssh',
  password: 'Z8kIG90Ny5obXEq4lBlk',
  tryKeyboard: true,
  readyTimeout: 20000,
  debug: (info) => {
    if (info.includes('auth') || info.includes('AUTH') || info.includes('publickey') || info.includes('password')) {
      console.log('[SSH Debug]:', info);
    }
  }
};

const localZipPath = path.resolve(__dirname, '../deploy_radardesk.zip');

function execCommand(conn, cmd) {
  return new Promise((resolve, reject) => {
    conn.exec(cmd, (err, stream) => {
      if (err) return reject(err);
      let stdout = '';
      let stderr = '';
      stream.on('close', (code) => {
        resolve({ code, stdout, stderr });
      }).on('data', (data) => {
        stdout += data.toString();
      }).stderr.on('data', (data) => {
        stderr += data.toString();
      });
    });
  });
}

function uploadFile(conn, localPath, remotePath) {
  return new Promise((resolve, reject) => {
    conn.sftp((err, sftp) => {
      if (err) return reject(err);
      const readStream = fs.createReadStream(localPath);
      const writeStream = sftp.createWriteStream(remotePath);
      writeStream.on('close', () => resolve());
      writeStream.on('error', (err) => reject(err));
      readStream.pipe(writeStream);
    });
  });
}

async function run() {
  console.log(`Connecting to ${config.host} as ${config.username}...`);
  const conn = new Client();

  conn.on('keyboard-interactive', (name, instructions, instructionsLang, prompts, finish) => {
    console.log('Received keyboard-interactive auth challenge');
    finish([config.password]);
  });

  conn.on('ready', async () => {
    console.log('SSH connection established successfully!');
    try {
      // 1. Inspect directories
      console.log('Inspecting htdocs structure...');
      const checkResult = await execCommand(conn, 'pwd && ls -la htdocs && ls -la htdocs/radardesk.travelradar.aero 2>/dev/null || true');
      console.log('Current structure:\n', checkResult.stdout);

      // Determine where the web files should go
      // In CloudPanel, if htdocs contains index.html, we update htdocs.
      // If htdocs/radardesk.travelradar.aero exists, we can deploy to both or the configured one.
      const remoteZip = 'htdocs/deploy_radardesk.zip';
      console.log(`Uploading ${localZipPath} -> ${remoteZip}...`);
      await uploadFile(conn, localZipPath, remoteZip);
      console.log('Upload complete.');

      // Extract in htdocs
      console.log('Extracting archive into htdocs...');
      const unzipCmd = `
        cd htdocs && \
        if command -v unzip >/dev/null 2>&1; then \
          unzip -o deploy_radardesk.zip; \
        elif command -v python3 >/dev/null 2>&1; then \
          python3 -m zipfile -e deploy_radardesk.zip .; \
        elif command -v tar >/dev/null 2>&1; then \
          tar -xf deploy_radardesk.zip; \
        fi && \
        if [ -d radardesk.travelradar.aero ]; then \
          cp -rf assets favicon.ico index.html logo.png placeholder.svg robots.txt _redirects radardesk.travelradar.aero/ 2>/dev/null || true; \
        fi && \
        rm -f deploy_radardesk.zip && \
        ls -la
      `;
      const extractResult = await execCommand(conn, unzipCmd);
      console.log('Extraction output:\n', extractResult.stdout);
      if (extractResult.stderr) console.error('Extraction stderr:\n', extractResult.stderr);

      // Check NGINX vhost or site config if accessible
      const vhostCheck = await execCommand(conn, 'cat /etc/nginx/sites-enabled/*radardesk* 2>/dev/null || true');
      if (vhostCheck.stdout) {
        console.log('Vhost snippet:\n', vhostCheck.stdout.slice(0, 500));
      }

      console.log('\nDeployment completed successfully!');
    } catch (e) {
      console.error('Deployment error:', e);
    } finally {
      conn.end();
    }
  });

  conn.on('error', (err) => {
    console.error('Connection error:', err);
  });

  conn.on('banner', (msg) => {
    console.log('SSH Banner:', msg);
  });

  conn.connect(config);
}

run();
