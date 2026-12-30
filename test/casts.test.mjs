import { test } from "node:test";
import assert from "node:assert/strict";
import { analyze } from "../lib/react.mjs";
const casts = (s) => analyze("data.ts", s).filter((d) => d.rule === "type-assertion");
test("evita conversions forçades, també fora de React", () => {
  const d = casts(
    "const x = value as Item; const y = <Item>value; const z = value as unknown as Item;",
  );
  assert.equal(d.length, 3);
  assert.equal(d[2].severity, "error");
});
test("permet as const, satisfies i àlies", () =>
  assert.deepEqual(
    casts(
      `import {foo as bar} from 'x'; const list = ['ca'] as const satisfies readonly string[];`,
    ),
    [],
  ));
