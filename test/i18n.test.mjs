import { test } from "node:test";
import assert from "node:assert/strict";
import { analyze } from "../lib/react.mjs";
const check = (s) => analyze("Page.tsx", s).filter((d) => d.rule === "hardcoded-copy");
test("detecta text visible, alternatives accessibles i condicionals", () => {
  const d = check(
    `const View=()=> <div><img alt="Portada"/><input placeholder={'Nom'}/><button aria-label="Obre">Obre</button>{busy?'Espera':t('ready')}</div>`,
  );
  assert.equal(d.length, 5);
  assert.ok(d.every((x) => x.severity === "error"));
});
test("admet traduccions, valors dinàmics i atributs tècnics", () =>
  assert.deepEqual(
    check(
      `const View=()=> <div className="p-2"><img alt=""/><button type="button" aria-label={t('open')}>{i18n.formatMessage({id:'open'})}</button>{label}</div>`,
    ),
    [],
  ));
