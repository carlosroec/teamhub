const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { TOKENS, startServer, stopServer, resetState, request } = require('./helpers');

describe('TeamHub Smoke Tests', () => {
  let acmeWsId;
  let cloneWsId;
  let channelId;

  before(async () => {
    await startServer();
  });

  after(async () => {
    await stopServer();
  });

  beforeEach(async () => {
    await resetState();
  });

  // 1. Admin creates workspace
  it('admin creates workspace', async () => {
    const res = await request('POST', '/workspaces', TOKENS.acmeAdmin, { name: 'Acme HQ' });
    assert.equal(res.status, 201);
    assert.ok(res.body.id);
    assert.equal(res.body.name, 'Acme HQ');
    assert.equal(res.body.tenantId, 'tenant-acme');
    acmeWsId = res.body.id;
  });

  // 2. Member lists own-tenant workspaces
  it('member lists workspaces', async () => {
    const create = await request('POST', '/workspaces', TOKENS.acmeAdmin, { name: 'Acme HQ' });
    acmeWsId = create.body.id;

    const res = await request('GET', '/workspaces', TOKENS.acmeMember);
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.body));
    assert.ok(res.body.length >= 1);
  });

  // 3. Member reads own-tenant workspace
  it('member reads own-tenant workspace', async () => {
    const create = await request('POST', '/workspaces', TOKENS.acmeAdmin, { name: 'Acme HQ' });
    acmeWsId = create.body.id;

    const res = await request('GET', `/workspaces/${acmeWsId}`, TOKENS.acmeMember);
    assert.equal(res.status, 200);
    assert.equal(res.body.id, acmeWsId);
    assert.equal(res.body.name, 'Acme HQ');
  });

  // 4. Member clones a workspace
  it('member clones workspace', async () => {
    const create = await request('POST', '/workspaces', TOKENS.acmeAdmin, { name: 'Acme HQ' });
    acmeWsId = create.body.id;

    const res = await request('POST', `/workspaces/${acmeWsId}/clone`, TOKENS.acmeMember);
    assert.equal(res.status, 201);
    assert.ok(res.body.id);
    assert.notEqual(res.body.id, acmeWsId);
    cloneWsId = res.body.id;
  });

  // 5. Member shares their own clone
  it('member shares their clone', async () => {
    const create = await request('POST', '/workspaces', TOKENS.acmeAdmin, { name: 'Acme HQ' });
    acmeWsId = create.body.id;
    const clone = await request('POST', `/workspaces/${acmeWsId}/clone`, TOKENS.acmeMember);
    cloneWsId = clone.body.id;

    const res = await request('POST', `/workspaces/${cloneWsId}/share`, TOKENS.acmeMember);
    assert.equal(res.status, 200);
    assert.equal(res.body.workspace_id, cloneWsId);
    assert.ok(res.body.shared_at);
  });

  // 6. Member exports their own clone
  it('member exports their clone', async () => {
    const create = await request('POST', '/workspaces', TOKENS.acmeAdmin, { name: 'Acme HQ' });
    acmeWsId = create.body.id;
    const clone = await request('POST', `/workspaces/${acmeWsId}/clone`, TOKENS.acmeMember);
    cloneWsId = clone.body.id;

    const res = await request('GET', `/workspaces/${cloneWsId}/export`, TOKENS.acmeMember);
    assert.equal(res.status, 200);
    assert.equal(res.body.export_version, '1.0');
    assert.ok(res.body.workspace);
  });

  // 7. Member renames their own clone
  it('member renames their clone', async () => {
    const create = await request('POST', '/workspaces', TOKENS.acmeAdmin, { name: 'Acme HQ' });
    acmeWsId = create.body.id;
    const clone = await request('POST', `/workspaces/${acmeWsId}/clone`, TOKENS.acmeMember);
    cloneWsId = clone.body.id;

    const res = await request('PATCH', `/workspaces/${cloneWsId}`, TOKENS.acmeMember, { name: 'My Clone' });
    assert.equal(res.status, 200);
    assert.equal(res.body.name, 'My Clone');
  });

  // 8. Member creates channel & posts message
  it('member creates channel and posts message', async () => {
    const create = await request('POST', '/workspaces', TOKENS.acmeAdmin, { name: 'Acme HQ' });
    acmeWsId = create.body.id;

    const chRes = await request('POST', `/workspaces/${acmeWsId}/channels`, TOKENS.acmeMember, { name: 'general' });
    assert.equal(chRes.status, 201);
    assert.ok(chRes.body.id);
    channelId = chRes.body.id;

    const msgRes = await request('POST', `/channels/${channelId}/messages`, TOKENS.acmeMember, { text: 'Hello team!' });
    assert.equal(msgRes.status, 201);
    assert.equal(msgRes.body.text, 'Hello team!');
    assert.equal(msgRes.body.author, 'bob-id');
  });

  // 9. Member uploads & downloads public file
  it('member uploads and downloads file', async () => {
    const create = await request('POST', '/workspaces', TOKENS.acmeAdmin, { name: 'Acme HQ' });
    acmeWsId = create.body.id;

    const content = Buffer.from('hello world').toString('base64');
    const upRes = await request('POST', `/workspaces/${acmeWsId}/files`, TOKENS.acmeMember, {
      filename: 'notes.txt',
      content,
    });
    assert.equal(upRes.status, 201);
    assert.equal(upRes.body.filename, 'notes.txt');

    const dlRes = await request('GET', `/workspaces/${acmeWsId}/files/notes.txt`, TOKENS.acmeMember);
    assert.equal(dlRes.status, 200);
    assert.equal(dlRes.body.content, content);
  });

  // 10. Admin downloads internal file
  it('admin downloads internal file', async () => {
    const create = await request('POST', '/workspaces', TOKENS.acmeAdmin, { name: 'Acme HQ' });
    acmeWsId = create.body.id;

    const res = await request('GET', `/workspaces/${acmeWsId}/files/.internal/config.json`, TOKENS.acmeAdmin);
    assert.equal(res.status, 200);
    assert.ok(res.body.content);
  });
});
