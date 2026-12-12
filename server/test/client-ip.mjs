import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clientIp, isCloudflare } from '../clientIp.js';

// طلب كما يراه Express: ترويسات + عنوان الاتصال الفعلي
function req(headers, remoteAddress = '127.0.0.1', ip = '127.0.0.1') {
  const lower = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
  return { get: name => lower[name.toLowerCase()], socket: { remoteAddress }, ip };
}

test('Cloudflare ranges, v4, v6 and mapped v4', () => {
  assert.equal(isCloudflare('104.16.1.1'), true);
  assert.equal(isCloudflare('::ffff:162.158.5.5'), true);
  assert.equal(isCloudflare('2606:4700::1'), true);
  assert.equal(isCloudflare('8.8.8.8'), false);
  assert.equal(isCloudflare('not-an-ip'), false);
});

test('through Cloudflare: the visitor address comes from CF-Connecting-IP', () => {
  assert.equal(clientIp(req({ 'X-Real-IP': '172.70.1.2', 'CF-Connecting-IP': '5.6.7.8' })), '5.6.7.8');
});

test('straight to the server: a faked CF-Connecting-IP is ignored', () => {
  for (let i = 0; i < 3; i++) {
    const r = req({ 'X-Real-IP': '9.9.9.9', 'CF-Connecting-IP': `1.2.3.${i}` });
    assert.equal(clientIp(r), '9.9.9.9');
  }
});

test('X-Real-IP is trusted only from nginx on this machine', () => {
  const r = req({ 'X-Real-IP': '172.70.1.2', 'CF-Connecting-IP': '5.6.7.8' }, '203.0.113.9', '203.0.113.9');
  assert.equal(clientIp(r), '5.6.7.8'); // no X-Real-IP trust → old behaviour
});

test('garbage CF-Connecting-IP from Cloudflare falls back to the peer', () => {
  assert.equal(clientIp(req({ 'X-Real-IP': '172.70.1.2', 'CF-Connecting-IP': 'x' })), '172.70.1.2');
});

test('nginx without X-Real-IP keeps the old behaviour', () => {
  assert.equal(clientIp(req({ 'CF-Connecting-IP': '5.6.7.8' })), '5.6.7.8');
  assert.equal(clientIp(req({})), '127.0.0.1');
});
