// Read-only smoke check for the Electron renderer and Python bridge.
const { spawn } = require('node:child_process');
const net = require('node:net');
const path = require('node:path');

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

async function freePort() {
  const server = net.createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}

async function main() {
  const port = await freePort();
  const root = path.resolve(__dirname, '..');
  const child = spawn(require('electron'), [`--remote-debugging-port=${port}`, '--disable-gpu', '.'], {
    cwd: root, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe']
  });
  let logs = '';
  child.stdout.on('data', data => { logs += data; });
  child.stderr.on('data', data => { logs += data; });
  child.on('error', error => { logs += error.message; });
  let socket;
  try {
    let target;
    for (let i = 0; i < 100 && !target; i++) {
      await delay(150);
      try {
        const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
        target = pages.find(page => page.type === 'page' && page.url.includes('index.html'));
      } catch {}
    }
    if (!target) throw new Error('Electron did not expose the application page.');
    socket = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
    const evaluate = expression => new Promise((resolve, reject) => {
      const id = Math.floor(Math.random() * 1e9);
      const listener = event => {
        const message = JSON.parse(event.data);
        if (message.id !== id) return;
        socket.removeEventListener('message', listener);
        if (message.error) reject(new Error(message.error.message));
        else resolve(message.result.result.value);
      };
      socket.addEventListener('message', listener);
      socket.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, returnByValue: true } }));
    });
    let state;
    for (let i = 0; i < 100; i++) {
      state = await evaluate(`({ tabs: document.querySelectorAll('.organization-tab').length, status: document.querySelector('#status')?.textContent, bridge: !!window.tasksAPI })`);
      if (state?.tabs >= 2 || state?.status) break;
      await delay(150);
    }
    if (!state?.bridge || state.tabs < 2 || state.status) {
      throw new Error(`Renderer did not initialize: ${JSON.stringify(state)}`);
    }
    console.log('Electron renderer and Python bridge initialized successfully.');
  } catch (error) {
    if (logs) console.error(logs.slice(-3000));
    throw error;
  } finally {
    socket?.close();
    child.kill();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
