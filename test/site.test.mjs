// Guards the deploy layout: only public/ is served, and it carries the
// security headers. Run: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const jsonc = (s) => JSON.parse(s.replace(/^\s*\/\/.*$/gm, ''));

test('wrangler serves only ./public', () => {
  const cfg = jsonc(read('wrangler.jsonc'));
  assert.equal(cfg.assets.directory, './public');
});

test('public/ holds the site and nothing internal', () => {
  assert.ok(existsSync(new URL('public/index.html', root)));
  const files = readdirSync(new URL('public/', root));
  for (const f of files) {
    assert.ok(!/^\.(?!well-known$)/.test(f), `dotfile in public/: ${f}`);
    assert.ok(!/^(wrangler\.(jsonc?|toml)|package(-lock)?\.json|node_modules|test|\.dev\.vars)$/.test(f), `internal file in public/: ${f}`);
  }
});

test('public/_headers sets the security headers on every path', () => {
  const h = read('public/_headers');
  assert.match(h, /^\/\*$/m);
  assert.match(h, /^\s+Strict-Transport-Security: max-age=31536000$/m);
  assert.doesNotMatch(h, /includeSubDomains/i);
  assert.match(h, /^\s+X-Frame-Options: DENY$/m);
  assert.match(h, /^\s+X-Content-Type-Options: nosniff$/m);
  assert.match(h, /^\s+Referrer-Policy: strict-origin-when-cross-origin$/m);
});
