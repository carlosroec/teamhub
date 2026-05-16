const { Router } = require('express');
const path = require('path');
const store = require('../store');

const router = Router();

// 12. POST /workspaces/:wsId/files — Upload file
router.post('/workspaces/:wsId/files', (req, res) => {
  const ws = store.getWorkspaces()[req.params.wsId];
  if (!ws) return res.status(404).json({ error: 'Workspace not found' });

  if (ws.tenantId !== req.user.tenantId) {
    return res.status(403).json({ error: 'Access denied' });
  }

  const { filename, content } = req.body;
  if (!filename || !content) {
    return res.status(400).json({ error: 'filename and content (base64) are required' });
  }

  const wsFiles = store.getFiles()[req.params.wsId] || {};
  wsFiles[filename] = { content, uploader: req.user.userId };
  store.getFiles()[req.params.wsId] = wsFiles;

  res.status(201).json({ filename, workspace: req.params.wsId, uploader: req.user.userId });
});

// 13. GET /workspaces/:wsId/files/:filename — Download file
router.get('/workspaces/:wsId/files/:filename(*)', (req, res) => {
  const ws = store.getWorkspaces()[req.params.wsId];
  if (!ws) return res.status(404).json({ error: 'Workspace not found' });

  const requestedPath = req.params.filename;
  const resolvedPath = path.join(requestedPath);

  const wsFiles = store.getFiles()[req.params.wsId];
  if (!wsFiles) return res.status(404).json({ error: 'No files in workspace' });

  const file = wsFiles[resolvedPath];
  if (!file) return res.status(404).json({ error: 'File not found' });

  res.json({ filename: resolvedPath, content: file.content, uploader: file.uploader });
});

// 14. GET /workspaces/:wsId/files — List files
router.get('/workspaces/:wsId/files', (req, res) => {
  const ws = store.getWorkspaces()[req.params.wsId];
  if (!ws) return res.status(404).json({ error: 'Workspace not found' });

  const wsFiles = store.getFiles()[req.params.wsId] || {};
  const listing = Object.keys(wsFiles).map(name => ({
    filename: name,
    uploader: wsFiles[name].uploader,
  }));

  res.json(listing);
});

module.exports = router;
