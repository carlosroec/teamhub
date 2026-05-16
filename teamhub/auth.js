const TOKENS = {
  'acme-admin-key':   { userId: 'alice-id',   role: 'admin',  tenantId: 'tenant-acme' },
  'acme-member-key':  { userId: 'bob-id',     role: 'member', tenantId: 'tenant-acme' },
  'globex-admin-key': { userId: 'charlie-id', role: 'admin',  tenantId: 'tenant-globex' },
  'globex-member-key':{ userId: 'dave-id',    role: 'member', tenantId: 'tenant-globex' },
};

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid Authorization header' });
  }

  const token = authHeader.slice(7);
  const identity = TOKENS[token];
  if (!identity) {
    return res.status(401).json({ error: 'Invalid token' });
  }

  req.user = { ...identity };
  next();
}

function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin role required' });
  }
  next();
}

module.exports = { authMiddleware, requireAdmin };
