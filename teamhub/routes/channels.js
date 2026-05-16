const { Router } = require('express');
const store = require('../store');

const router = Router();

// 8. POST /workspaces/:wsId/channels — Create channel
router.post('/workspaces/:wsId/channels', (req, res) => {
  const ws = store.getWorkspaces()[req.params.wsId];
  if (!ws) return res.status(404).json({ error: 'Workspace not found' });

  if (ws.tenantId !== req.user.tenantId) {
    return res.status(403).json({ error: 'Access denied' });
  }

  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });

  const id = store.generateId();
  const channel = {
    id,
    name,
    workspaceId: req.params.wsId,
    tenantId: req.user.tenantId,
    createdBy: req.user.userId,
    createdAt: new Date().toISOString(),
  };

  store.getChannels()[id] = channel;
  store.getMessages()[id] = [];

  res.status(201).json(channel);
});

// 9. GET /workspaces/:wsId/channels — List channels in workspace
router.get('/workspaces/:wsId/channels', (req, res) => {
  const ws = store.getWorkspaces()[req.params.wsId];
  if (!ws) return res.status(404).json({ error: 'Workspace not found' });

  const channels = Object.values(store.getChannels())
    .filter(ch => ch.workspaceId === req.params.wsId);

  res.json(channels);
});

// 10. GET /channels/:id/messages — Read messages
router.get('/channels/:id/messages', (req, res) => {
  const channel = store.getChannels()[req.params.id];
  if (!channel) return res.status(404).json({ error: 'Channel not found' });

  const msgs = store.getMessages()[req.params.id] || [];
  res.json(msgs);
});

// 11. POST /channels/:id/messages — Post message
router.post('/channels/:id/messages', (req, res) => {
  const channel = store.getChannels()[req.params.id];
  if (!channel) return res.status(404).json({ error: 'Channel not found' });

  if (channel.tenantId !== req.user.tenantId) {
    return res.status(403).json({ error: 'Access denied' });
  }

  const { text } = req.body;
  if (!text) return res.status(400).json({ error: 'text is required' });

  const msg = {
    id: store.generateId(),
    channelId: req.params.id,
    author: req.user.userId,
    text,
    createdAt: new Date().toISOString(),
  };

  if (!store.getMessages()[req.params.id]) {
    store.getMessages()[req.params.id] = [];
  }
  store.getMessages()[req.params.id].push(msg);

  res.status(201).json(msg);
});

module.exports = router;
