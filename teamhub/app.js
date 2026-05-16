const express = require('express');
const { authMiddleware } = require('./auth');
const store = require('./store');
const workspaceRoutes = require('./routes/workspaces');
const channelRoutes = require('./routes/channels');
const fileRoutes = require('./routes/files');

function createApp() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health check (no auth)
  app.get('/health', (_req, res) => res.json({ status: 'ok' }));

  // Reset state (for tests)
  app.post('/reset', (_req, res) => {
    store.reset();
    res.json({ status: 'reset' });
  });

  // Auth required for all API routes
  app.use(authMiddleware);

  // Mount routes
  app.use('/workspaces', workspaceRoutes);
  app.use('/', channelRoutes);
  app.use('/', fileRoutes);

  return app;
}

// If run directly, start the server
if (require.main === module) {
  const app = createApp();
  const port = process.env.PORT || 3000;
  app.listen(port, () => console.log(`TeamHub API listening on port ${port}`));
}

module.exports = { createApp };
