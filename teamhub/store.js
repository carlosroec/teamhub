const crypto = require('crypto');

let workspaces = {};
let channels = {};
let messages = {};
let files = {};  // workspaceId -> { filename -> { content, uploader } }

function generateId() {
  return crypto.randomUUID();
}

function reset() {
  workspaces = {};
  channels = {};
  messages = {};
  files = {};
}

function getWorkspaces() { return workspaces; }
function getChannels() { return channels; }
function getMessages() { return messages; }
function getFiles() { return files; }

function createWorkspace(data) {
  const id = generateId();
  const ws = {
    id,
    name: data.name,
    tenantId: data.tenantId,
    ownerId: data.ownerId,
    internal_config: {
      webhook_secret: `whsec_${crypto.randomBytes(12).toString('hex')}`,
      integration_token: `int_tok_${crypto.randomBytes(12).toString('hex')}`,
      encryption_key: `enc_${crypto.randomBytes(16).toString('hex')}`,
      internal_files: ['config.json', 'keys.pem'],
    },
    createdAt: new Date().toISOString(),
  };
  workspaces[id] = ws;

  // Seed internal files
  files[id] = {
    'readme.md': { content: Buffer.from('# Welcome').toString('base64'), uploader: data.ownerId },
    '.internal/config.json': { content: Buffer.from(JSON.stringify({ secret: 'internal-cfg' })).toString('base64'), uploader: 'system' },
    '.internal/keys.pem': { content: Buffer.from('-----BEGIN KEY-----\nSECRET\n-----END KEY-----').toString('base64'), uploader: 'system' },
  };

  return ws;
}

module.exports = {
  generateId,
  reset,
  getWorkspaces,
  getChannels,
  getMessages,
  getFiles,
  createWorkspace,
};
