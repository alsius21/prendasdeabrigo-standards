import { test } from "node:test";
import assert from "node:assert/strict";
import { analyze } from "../lib/react.mjs";
const check = (s) => analyze("Card.tsx", s).filter((d) => d.rule === "colocate-props");
test("props externes, també amb àlies i desestructuració", () => {
  const d = check(
    `import type {CardProps as Inputs} from './card.types'; const Card=({label}:Inputs)=><div>{label}</div>`,
  );
  assert.equal(d.length, 1);
  assert.equal(d[0].severity, "error");
});
test("admet props locals amb contractes externs, tipus de tercers i funcions ordinàries", () =>
  assert.deepEqual(
    check(
      `import type {Copy,OtherProps} from './copy.types'; import type {ButtonProps} from 'ui-kit'; interface CardProps{copy:Copy} function Card(p:CardProps){return <div/>} function Button(p:ButtonProps){return <button/>} function helper(p:OtherProps){return p}`,
    ),
    [],
  ));
