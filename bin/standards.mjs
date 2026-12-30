#!/usr/bin/env node
import { existsSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
const [command, ...args] = process.argv.slice(2);
const agentText = `# @prendasdeabrigo/standards

Abans de tocar codi, llegeix .agents/skills/prendasdeabrigo/SKILL.md.
Aplica el criteri al canvi i comprova'l amb standards check i els scripts de lint i format del projecte.
No amaguis avisos. Explica les excepcions i quines proves has executat.
`;
function init() {
  const skill = "skills/prendasdeabrigo";
  const files = new Map([
    ["standards.json", '{\n  "compiler": false,\n  "strict": false\n}\n'],
    ["AGENTS.md", agentText],
  ]);
  for (const name of ["SKILL.md", "references/examples.md"])
    files.set(`.agents/${skill}/${name}`, readFileSync(join(root, skill, name), "utf8"));
  for (const file of files.keys()) {
    let dir = ".";
    for (const part of file.split("/").slice(0, -1)) {
      dir = join(dir, part);
      if (existsSync(dir) && !lstatSync(dir).isDirectory())
        throw Error(`Directori no segur: ${dir}`);
    }
  }
  for (const [file, text] of files) {
    if (existsSync(file)) {
      console.log("Conservat:", file);
      continue;
    }
    mkdirSync(join(file, ".."), { recursive: true });
    writeFileSync(file, text, { flag: "wx" });
    console.log("Creat:", file);
  }
  console.log(
    "Si ja tenies AGENTS.md, afegeix-hi la referència a .agents/skills/prendasdeabrigo/SKILL.md.",
  );
}
try {
  if (!command || command === "--help")
    console.log("standards init | check | audit [--strict] [--json]");
  else if (command === "init" && !args.length) init();
  else if (
    ["audit", "check"].includes(command) &&
    args.every((a) => ["--strict", "--json"].includes(a))
  ) {
    const { run } = await import("../lib/run.mjs");
    process.exitCode = run(command, args);
  } else throw Error("Ús: standards init | check | audit [--strict] [--json]");
} catch (e) {
  console.error(e.message);
  process.exitCode = 2;
}
