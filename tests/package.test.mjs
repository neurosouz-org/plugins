import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { createFakePluginHost, experimental_scanPublicSdkOnly } from "@get-bb/plugin-sdk/testing";
import plugin from "../dist/server.js";

const read = p => readFileSync(p, "utf8");
const json = p => JSON.parse(read(p));
const pkg = json("package.json");
const base = "./plugins/neurosouz";
const names = ["neurosouz-contribute", "neurosouz-proof"];
const catalog = json(".agents/plugins/marketplace.json");
const claude = json(".claude-plugin/marketplace.json");

test("BB and both marketplaces resolve the same skills", () => {
  assert.deepEqual(pkg.bb.skills.map(d => resolve(d)), [resolve(base, "skills")]);
  assert.equal(claude.name, "neurosouz");
  assert.equal(catalog.name, claude.name);
  for (const [market,dir] of [[catalog,catalog.plugins[0].source.path],[claude,claude.plugins[0].source]]) {
    assert.equal(market.plugins.length,1);
    assert.equal(market.plugins[0].name,"neurosouz");
    assert.equal(dir,base);
  }
  for(const manifest of ["plugin.json",".claude-plugin/plugin.json"]){
    const plugin=json(base+"/"+manifest);
    assert.equal(plugin.name, "neurosouz");
    assert.equal(plugin.version, pkg.version);
    assert.equal(plugin.description, pkg.bb.description);
  }
  assert.equal(catalog.plugins[0].policy.installation, "AVAILABLE");
});

test("Skill headers match directories and docs. No frozen copy of library data", () => {
  assert.deepEqual(readdirSync(base+"/skills").sort(), names);
  for(const name of names){
    const path=base.slice(2)+"/skills/"+name+"/SKILL.md";
    const text=read(path);
    assert.equal(text.split("\n")[1], "name: "+name);
    assert.match(text, /^description: ".+"$/m);
    assert.ok(read("README.md").includes("]("+path+")"));
    assert.ok(text.includes("https://github.com/neurosouz/library"));
  }
  for(const path of ["map", "lab", "skills", base+"/map", base+"/lab", base+"/hooks", base+"/.mcp.json"]){
    assert.equal(existsSync(path), false, path);
  }
});

test("BB plugin loads with no SDK calls or runtime dependencies",async () => {
  assert.equal(pkg.dependencies, undefined);
  const meta=json("dist/server.meta.json");
  assert.equal(meta.pluginId,"neurosouz");
  assert.equal(meta.pluginVersion,pkg.version);
  const audit=await experimental_scanPublicSdkOnly(process.cwd());
  assert.deepEqual(audit.violations,[]);
  assert.deepEqual(audit.privateDependencies,[]);
  const {bb,harness}=createFakePluginHost({pluginId:meta.pluginId, agentSkillIds:names});
  try {
    await plugin(bb);
    assert.deepEqual(harness.inspection.sdk.calls, []);
  } finally { await harness.lifecycle.dispose(); }
});

test("Organisation, installation id and manifest links agree", () => {
  const owner = catalog.name;
  const repo = 'https://github.com/' + owner + '/plugins';
  assert.equal(pkg.repository.url, 'git+' + repo + '.git');
  assert.equal(catalog.plugins[0].name + '@' + owner, 'neurosouz@neurosouz');
  for (const manifest of ['plugin.json', '.claude-plugin/plugin.json']) {
    const meta = json(base + '/' + manifest);
    assert.equal(meta.author.url, 'https://github.com/' + owner);
    assert.equal(meta.repository, repo);
    assert.equal(meta.homepage, repo);
  }
});
