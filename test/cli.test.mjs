import { test } from "node:test";
import assert from "node:assert/strict";
import {
  rmSync,
  mkdirSync,
  mkdtempSync,
  writeFileSync,
  readFileSync,
  existsSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
const cli = fileURLToPath(new URL("../bin/standards.mjs", import.meta.url));
function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), "standards-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(join(dir, "package.json"), "{}");
  const run = (...args) =>
    spawnSync(process.execPath, [cli, ...args], { cwd: dir, encoding: "utf8" });
  return { dir, run };
}
test("init preserves existing instructions and is idempotent", (t) => {
  const { dir, run } = fixture(t);
  const agents = join(dir, "AGENTS.md");
  writeFileSync(agents, "Keep me");
  const first = run("init");
  assert.equal(first.status, 0, first.stderr);
  assert.equal(readFileSync(agents, "utf8"), "Keep me");
  assert.ok(existsSync(join(dir, ".agents/skills/prendasdeabrigo/SKILL.md")));
  const config = join(dir, "standards.json");
  writeFileSync(config, '{"strict":true}');
  assert.equal(run("init").status, 0);
  assert.equal(readFileSync(config, "utf8"), '{"strict":true}');
});
test("audit catches translated slide descriptors without blocking by default", (t) => {
  const { dir, run } = fixture(t);
  writeFileSync(
    join(dir, "Hero.tsx"),
    `import 'react'; export function Hero({alt}) {const slides=[{src:'one.webp',alt},{src:'two.webp',alt}];return <div>{slides.length}</div>}`,
  );
  const audit = run("audit", "--json");
  assert.equal(audit.status, 0, audit.stderr);
  assert.ok(JSON.parse(audit.stdout).diagnostics.some((d) => d.rule === "static-render"));
  assert.equal(run("audit", "--strict").status, 1);
});
test("check blocks missing alt and accepts the corrected image", (t) => {
  const { dir, run } = fixture(t);
  const f = join(dir, "Photo.tsx");
  writeFileSync(f, 'export const Photo = () => <img src="a" />;');
  const bad = run("check", "--json");
  assert.equal(bad.status, 1, bad.stderr);
  assert.match(bad.stdout, /alt-text/);
  writeFileSync(f, 'export const Photo = () => <img src="a" alt={t("photo.alt")} />;');
  const good = run("check");
  assert.equal(good.status, 0, good.stdout + good.stderr);
});
test("invalid config and empty scopes do not silently pass", (t) => {
  const { dir, run } = fixture(t);
  assert.equal(run("audit").status, 2);
  writeFileSync(join(dir, "standards.json"), '{"strict":"false"}');
  assert.equal(run("check").status, 2);
});
test("no revisa dependències sense gitignore", (t) => {
  const { dir, run } = fixture(t);
  mkdirSync(join(dir, "node_modules"));
  writeFileSync(join(dir, "node_modules", "external.js"), "debugger;");
  writeFileSync(join(dir, "app.ts"), "export const id=1;");
  const result = run("check", "--json");
  assert.equal(JSON.parse(result.stdout).summary.files, 1);
  assert.equal(result.status, 0);
});
test("la revisió independent no imposa cap linter ni formatador", (t) => {
  const { dir, run } = fixture(t);
  writeFileSync(join(dir, "a.ts"), "debugger;");
  writeFileSync(join(dir, ".gitignore"), "generated/");
  mkdirSync(join(dir, "generated"));
  writeFileSync(join(dir, "generated", "ignored.ts"), "const x=value as any;");
  const result = run("check", "--json");
  assert.equal(result.status, 0, result.stdout);
  assert.equal(JSON.parse(result.stdout).summary.files, 1);
});
