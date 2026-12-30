import { test } from "node:test";
import assert from "node:assert/strict";
import { analyze } from "../lib/react.mjs";
const queries = (s) => analyze("View.tsx", s).filter((d) => d.rule === "inline-query");
test("detecta consultes de dades, també dins d’un efecte", () => {
  const d = queries(
    `import {useQuery as load} from '@tanstack/react-query'; function View(){ const q=load({queryKey:['items'],queryFn:getItems}); useEffect(()=>{fetch('/items')},[]); return <List data={q.data}/>}`,
  );
  assert.equal(d.length, 2);
  assert.ok(d.every((x) => x.severity === "warning"));
});
test("admet hooks de domini, consultes externes i selectors del DOM", () =>
  assert.deepEqual(
    queries(
      `import {useQuery} from '@tanstack/react-query'; function useItems(){return useQuery({queryFn:()=>fetch('/items')})} function View(){const q=useItems(); const profile=useQuery(profileOptions(id)); return <List data={q.data} />}`,
    ),
    [],
  ));
