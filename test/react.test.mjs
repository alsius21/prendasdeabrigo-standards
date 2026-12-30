import { test } from "node:test";
import assert from "node:assert/strict";
import { analyze } from "../lib/react.mjs";

const rules = (source, options) =>
  analyze("Example.tsx", source, options).map(({ rule }) => rule);

test("detecta declaracions estàtiques i descriptors parcialment estàtics", () => {
  const findings = analyze(
    "Example.tsx",
    `function Card({ alt }) {
    const items = [1, { label: 'a' }];
    const image = { src: '/a.png', width: 20, alt };
    return <img {...image} />;
  }`,
  );
  assert.deepEqual(
    findings.map((x) => x.rule),
    ["static-render", "static-render"],
  );
  assert.match(findings[1].message, /part estàtica/i);
  assert.deepEqual(
    findings.map((x) => x.line),
    [2, 3],
  );
  assert.ok(findings.every((x) => x.severity === "warning"));
});

test("ignora declaracions dinàmiques, imbricades i funcions ordinàries", () => {
  assert.deepEqual(
    rules(`function helper() { const a = [1]; }
    function Card({ value }) {
      const a = [value];
      function handler() { const b = [1]; }
      return <div onClick={handler}>{a}</div>;
    }`),
    [],
  );
});

test("reconeix imports React i àlies, sense confondre altres hooks", () => {
  const source = `import * as R from 'react';
    import { useState as state, useEffect as effect, useCallback as callback, useMemo as memo } from 'react';
    function Card() {
      state(0); state(0); R.useState(0); state(0); state(0);
      effect(() => {}, []); callback(() => 1, []); memo(() => 42, []);
      return <div />;
    }`;
  assert.deepEqual(rules(source), [
    "many-state",
    "review-effect",
    "review-callback",
    "trivial-memo",
  ]);
  assert.deepEqual(
    rules(
      `import { useEffect } from 'other'; function Card() { useEffect(() => {}, []); return <div />; }`,
    ),
    [],
  );
});

test("el compilador avisa de memoització manual sense duplicar avisos trivials", () => {
  const source = `import React, { useMemo as memo } from 'react';
    const Card = () => { memo(() => 1, []); React.useCallback(() => 1, []); return <div />; };`;
  assert.deepEqual(rules(source, { compiler: true }), ["manual-memo", "manual-memo"]);
});

test("detecta formatadors Intl i components llargs", () => {
  const source = `const Card = () => {\n${"\n".repeat(150)}  const fmt = new Intl.DateTimeFormat('ca');\n  return <div />;\n};`;
  assert.deepEqual(rules(source), ["long-component", "intl-render"]);
});

test("no analitza components dins de cadenes ni objectes dinàmics", () => {
  assert.deepEqual(
    rules(`const text = "function Card() { const x = [1]; }";
    const Card = () => { const x = { value: getValue() }; return <div />; };`),
    [],
  );
});
