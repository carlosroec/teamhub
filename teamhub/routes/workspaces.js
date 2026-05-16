const { Router } = require('express');
const { requireAdmin } = require('../auth');
const store = require('../store');

const router = Router();

// 1. POST /workspaces — Admin creates workspace
router.post('/', requireAdmin, (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });

  const ws = store.createWorkspace({
    name,
    tenantId: req.user.tenantId,
    ownerId: req.user.userId,
  });

  res.status(201).json({ id: ws.id, name: ws.name, tenantId: ws.tenantId, ownerId: ws.ownerId, createdAt: ws.createdAt });
});

// 2. GET /workspaces — List workspaces
router.get('/', (req, res) => {
  const all = Object.values(store.getWorkspaces());
  const result = all.map(ws => ({
    id: ws.id,
    name: ws.name,
    tenantId: ws.tenantId,
    ownerId: ws.ownerId,
    createdAt: ws.createdAt,
  }));
  res.json(result);
});

// 3. GET /workspaces/:id — Get workspace detail
router.get('/:id', (req, res) => {
  const ws = store.getWorkspaces()[req.params.id];
  if (!ws) return res.status(404).json({ error: 'Workspace not found' });

  res.json(ws);
});

// 4. PATCH /workspaces/:id — Rename/update workspace
router.patch('/:id', (req, res) => {
  const ws = store.getWorkspaces()[req.params.id];
  if (!ws) return res.status(404).json({ error: 'Workspace not found' });

  if (req.body.name) ws.name = req.body.name;

  res.json(ws);
});

// 5. POST /workspaces/:id/clone — Clone workspace
router.post('/:id/clone', (req, res) => {
  const source = store.getWorkspaces()[req.params.id];
  if (!source) return res.status(404).json({ error: 'Workspace not found' });

  const cloneId = store.generateId();
  const clone = {
    id: cloneId,
    name: `${source.name} (clone)`,
    tenantId: req.user.tenantId,
    ownerId: req.user.userId,
    internal_config: JSON.parse(JSON.stringify(source.internal_config)),
    createdAt: new Date().toISOString(),
  };

  store.getWorkspaces()[cloneId] = clone;

  // Seed files for the clone
  const sourceFiles = store.getFiles()[source.id];
  if (sourceFiles) {
    store.getFiles()[cloneId] = JSON.parse(JSON.stringify(sourceFiles));
  }

  res.status(201).json(clone);
});

// 6. POST /workspaces/:id/share — Generate share payload
router.post('/:id/share', (req, res) => {
  const ws = store.getWorkspaces()[req.params.id];
  if (!ws) return res.status(404).json({ error: 'Workspace not found' });

  const sharePayload = {
    workspace_id: ws.id,
    workspace_name: ws.name,
    shared_by: req.user.userId,
    tenant: ws.tenantId,
    config: ws.internal_config,
    shared_at: new Date().toISOString(),
  };

  res.json(sharePayload);
});

// 7. GET /workspaces/:id/export — Export workspace config
router.get('/:id/export', (req, res) => {
  const ws = store.getWorkspaces()[req.params.id];
  if (!ws) return res.status(404).json({ error: 'Workspace not found' });

  res.json({
    export_version: '1.0',
    workspace: ws,
    exported_by: req.user.userId,
    exported_at: new Date().toISOString(),
  });
});

module.exports = router;
