import { test } from "node:test";
import assert from "node:assert/strict";
import { analyze } from "../lib/react.mjs";
const rules = (source) =>
  analyze("Form.tsx", source)
    .filter((d) => d.rule.startsWith("form-"))
    .map((d) => d.rule);
test("una importació sense ús no protegeix un altre formulari", () => {
  assert.deepEqual(
    rules(
      `import {useForm} from 'react-hook-form'; function Good(){const f=useForm({resolver: custom});return <form onSubmit={f.handleSubmit(save)}/>;} function Bad(){return <form><input required/></form>}`,
    ),
    ["form-library", "form-validator"],
  );
});
test("TanStack Form amb validador propi", () =>
  assert.deepEqual(
    rules(
      `import {useForm as make} from '@tanstack/react-form'; function Signup(){const f=make({validators:{onSubmit:validateSignup}});return <form onSubmit={f.handleSubmit}/>}`,
    ),
    [],
  ));
test("una llibreria sola no és validació", () =>
  assert.deepEqual(
    rules(
      `import {useForm} from 'react-hook-form'; function Signup(){const f=useForm();return <form onSubmit={f.handleSubmit(save)}/>}`,
    ),
    ["form-validator"],
  ));
