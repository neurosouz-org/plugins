import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const spec = JSON.parse(read('install.json'));
const readme = read('README.md');
const source = 'https://github.com/neurosouz/plugins';
const tag = 'v' + JSON.parse(read('package.json')).version;

test('Agent data describes this release and all skills in the package', () => {
  assert.equal(spec.schema_version, 1);
  assert.equal(spec.plugin.name, 'neurosouz');
  assert.equal(spec.plugin.repository, source);
  assert.equal(spec.plugin.tag, tag);
  assert.match(spec.plugin.commit, /^[a-f0-9]{40}$/);
  assert.deepEqual(spec.verify_source, ['git', 'ls-remote', source+'.git', 'refs/tags/'+tag, 'refs/tags/'+tag+'^{}']);
  const skills = readdirSync(new URL('../plugins/neurosouz/skills/', import.meta.url));
  assert.deepEqual(Object.keys(spec.plugin.skills).sort(), skills.sort());
  assert.ok(readme.includes('https://raw.githubusercontent.com/neurosouz/plugins/main/install.json'));
  for (const link of Object.values(spec.community).filter(item => item.startsWith('https:'))) {
    assert.ok(link.startsWith('https://github.com/neurosouz/library'));
    assert.ok(readme.includes(link));
  }
});

test('Fresh installs use the pinned release, match manual commands and keep existing registries', () => {
  const fullName = 'neurosouz@neurosouz';
  const gitUrl = source+'.git';
  const {bb, claude_code:claude, codex} = spec.clients;
  assert.deepEqual(bb.install, [['bb', 'plugin', 'install', 'git:'+gitUrl+'@'+tag]]);
  assert.deepEqual(claude.install, [['claude','plugin','install','neurosouz','--marketplace',gitUrl+'#'+tag]]);
  assert.deepEqual(claude.install_from_existing, [['claude','plugin','install',fullName]]);
  assert.deepEqual(claude.if_marketplace_flag_missing, [
    ['claude','plugin','marketplace','add',gitUrl+'#'+tag], ...claude.install_from_existing
  ]);
  assert.deepEqual(codex.install_from_existing, [['codex','plugin','add',fullName]]);
  assert.deepEqual(codex.install, [
    ['codex','plugin','marketplace','add',gitUrl,'--ref',tag], ...codex.install_from_existing
  ]);
  const manual = readme.split('\n').map(line => line.replaceAll("'", ''));
  for (const argv of [...bb.install, ...claude.install, ...claude.if_marketplace_flag_missing, ...codex.install]) {
    assert.ok(manual.includes(argv.join(' ')), argv.join(' '));
  }
});

test('Inspect and verify call only client information commands', () => {
  const allowed = /^(bb (plugin (list|source neurosouz)|skill list)|claude plugin (list|marketplace list|install --help|details neurosouz@neurosouz)|codex plugin (marketplace list|list|list --marketplace neurosouz) --json)$/;
  for (const client of Object.values(spec.clients)) {
    assert.ok(client.inspect.length && client.verify.length);
    for (const argv of [...client.inspect, ...client.verify]) {
      assert.match(argv.join(' '), allowed);
      assert.equal(argv[0], client.install[0][0]);
    }
  }
});

test('Discovery does not imply invocation or permission to replace a pinned version', () => {
  assert.match(spec.workflow.join(' '), /вызов/)
  assert.match(spec.workflow.join(' '), /не заменяй/i)
  assert.match(spec.clients.codex.expect,/neurosouz:neurosouz-proof/)
  assert.match(spec.first_try.graph, /max_up/)
  assert.doesNotMatch(JSON.stringify(spec),/оба имени|оба навыка|обоих навыков/)
  for(const name of Object.keys(spec.plugin.skills)) assert.ok(readme.includes(name))
})

test('Check for an existing installation across catalogues before adding a copy', () => {
  const { claude_code: claude, codex } = spec.clients;
  assert.ok(claude.inspect.some(argv => argv.join(' ') === 'claude plugin list'));
  assert.ok(codex.inspect.some(argv => argv.join(' ') === 'codex plugin list --json'));
  assert.match(spec.workflow.join(' '), /из другого каталога.*остановись до установки второй копии/);
  assert.ok(readme.includes('neurosouz@neurosouz'));
});
