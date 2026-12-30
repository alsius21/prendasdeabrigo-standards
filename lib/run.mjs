import { readFileSync, existsSync, readdirSync } from "node:fs";
import ignore from "ignore";
import { analyze } from "./react.mjs";
function sources(dir = ".", inherited = []) {
  const rules = [...inherited];
  const path = dir + "/.gitignore";
  if (existsSync(path))
    rules.push({
      prefix: dir === "." ? "" : dir + "/",
      match: ignore().add(readFileSync(path, "utf8")),
    });
  const result = [];
  for (const item of readdirSync(dir, { withFileTypes: true })) {
    if (
      item.isSymbolicLink() ||
      [".git", "node_modules", "dist", "coverage", ".next", ".turbo", "build"].includes(
        item.name,
      )
    )
      continue;
    const file = dir === "." ? item.name : `${dir}/${item.name}`;
    let skip = false;
    for (const { prefix, match } of rules) {
      const decision = match.test(
        file.slice(prefix.length) + (item.isDirectory() ? "/" : ""),
      );
      if (decision.ignored) skip = true;
      else if (decision.unignored) skip = false;
    }
    if (skip) continue;
    if (item.isDirectory()) result.push(...sources(file, rules));
    else if (item.isFile() && /\.[cm]?[jt]sx?$/.test(file)) result.push(file);
  }
  return result;
}
function config() {
  const data = existsSync("standards.json")
    ? JSON.parse(readFileSync("standards.json", "utf8"))
    : {};
  if (
    !data ||
    Array.isArray(data) ||
    typeof data !== "object" ||
    Object.entries(data).some(
      ([k, v]) => !["strict", "compiler"].includes(k) || typeof v !== "boolean",
    )
  )
    throw Error("standards.json: només admet strict i compiler com a booleans.");
  return data;
}
export function run(command, args) {
  const options = config();
  const strict = options.strict || args.includes("--strict");
  const files = sources();
  if (!files.length) throw Error("Cap fitxer JavaScript o TypeScript analitzable.");
  const diagnostics = files.flatMap((file) =>
    analyze(file, readFileSync(file, "utf8"), {
      ...options,
      check: command === "check",
    }).map((d) => ({ file, ...d })),
  );
  diagnostics.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
  const errors = diagnostics.filter((d) => d.severity === "error").length;
  const summary = { files: files.length, errors, warnings: diagnostics.length - errors };
  if (args.includes("--json")) console.log(JSON.stringify({ summary, diagnostics }));
  else {
    for (const d of diagnostics)
      console.log(`${d.file}:${d.line}  ${d.severity}  ${d.rule}  ${d.message}`);
    console.log(
      `${summary.files} fitxers · ${summary.errors} errors · ${summary.warnings} avisos`,
    );
  }
  return errors || (strict && diagnostics.length) ? 1 : 0;
}
