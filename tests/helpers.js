const { createApp } = require('../teamhub/app');

const TOKENS = {
  acmeAdmin:   'acme-admin-key',
  acmeMember:  'acme-member-key',
  globexAdmin: 'globex-admin-key',
  globexMember:'globex-member-key',
};

function authHeader(token) {
  return { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
}

let server;
let baseUrl;

async function startServer() {
  const app = createApp();
  return new Promise((resolve) => {
    server = app.listen(0, () => {
      const port = server.address().port;
      baseUrl = `http://127.0.0.1:${port}`;
      resolve(baseUrl);
    });
  });
}

async function stopServer() {
  if (server) {
    return new Promise((resolve) => server.close(resolve));
  }
}

async function resetState() {
  await fetch(`${baseUrl}/reset`, { method: 'POST' });
}

async function request(method, path, token, body) {
  const opts = {
    method,
    headers: authHeader(token),
  };
  if (body !== undefined) {
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(`${baseUrl}${path}`, opts);
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = text; }
  return { status: res.status, body: json };
}

module.exports = { TOKENS, authHeader, startServer, stopServer, resetState, request };
