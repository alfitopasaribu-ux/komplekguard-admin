const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = path => fs.readFileSync(require.resolve('../' + path));

test('review notifications show the neighborhood photo and open the matching admin notice', async () => {
  let notice, opened, done;
  const handlers = {};
  const self = {
    location: { origin: 'https://panel.test' },
    addEventListener(name, listener) { handlers[name] = listener; },
    registration: { async showNotification(title, options) { notice = { title, ...options }; } },
    clients: { async openWindow(url) { opened = url; } },
  };
  vm.runInNewContext(read('public/kg-push-sw.js').toString(), { self, URL });
  const waitUntil = p => { done = p; };
  const payload = { id: 'review-1', title: 'Perlu pemeriksaan', body: 'Uji' };
  handlers.push({ data: { json: () => payload }, waitUntil });
  await done;
  assert.equal(notice.title, payload.title);
  assert.equal(notice.icon, '/icons/gang-192.png');
  const icon = read('public' + notice.icon);
  assert.equal(icon.toString('hex', 0, 8), '89504e470d0a1a0a');
  assert.equal(icon.readUInt32BE(16), 192);
  assert.equal(icon.readUInt32BE(20), 192);
  handlers.notificationclick({ notification: { ...notice, close() {} }, waitUntil });
  await done;
  assert.equal(opened, 'https://panel.test/admin?kg_notice=review-1');
});

test('a subscribed panel checks its own worker once without requesting permission again', async () => {
  let updates = 0;
  const sub = { toJSON() { return { endpoint: 'test' }; } };
  const reg = { scope: 'https://panel.test/kg-push/', active: {},
    async update() { updates++; },
    pushManager: { async getSubscription() { return sub; } } };
  const Notification = { permission: 'granted' };
  const window = { isSecureContext: true, PushManager: {}, Notification };
  vm.runInNewContext(read('lib/browser-push.js').toString(), {
    window, URL, Notification, location: { origin: 'https://panel.test' },
    navigator: { serviceWorker: { async getRegistration() { return reg; } } },
    localStorage: { getItem() { return 'admin'; } },
  });
  async function status() { return JSON.parse(await window.kgPush('status', '', 'admin')); }
  assert.equal((await status()).active, true);
  assert.equal((await status()).subscription.endpoint, 'test');
  assert.equal(updates, 1);
});
