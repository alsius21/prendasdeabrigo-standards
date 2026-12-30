import { test } from "node:test";
import assert from "node:assert/strict";
import { analyze } from "../lib/react.mjs";
const styles = (s) => analyze("styles.ts", s).filter((d) => d.rule === "state-class-map");
test("detecta diccionaris de classes per estat fora del component", () =>
  assert.equal(
    styles(
      `const FEEDBACK_CLASSES: Record<Exclude<FeedbackKind, "idle">, string> = {sending: "text-muted-foreground",success:"text-success",warning:"text-amber-600",error:"text-destructive"};`,
    ).length,
    1,
  ));
test("admet els catàlegs i les variants del component", () =>
  assert.deepEqual(
    styles(
      `const labels={success:'feedback.success',error:'feedback.error'}; const feedback = cva('',{variants:{kind:{success:'text-success',error:'text-destructive'}}});`,
    ),
    [],
  ));
test("diferencia una utilitat construïda de classes completes", () => {
  const d = analyze(
    "Page.tsx",
    'const View=()=> <div className={`text-${color}-600 ${active ? "bg-red-500" : "bg-blue-500"}`} />',
  );
  assert.equal(d.filter((x) => x.rule === "dynamic-utility").length, 1);
});
