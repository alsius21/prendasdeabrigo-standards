import ts from "typescript";
const libraries = new Set(["react-hook-form", "@tanstack/react-form"]);
const queryHooks = new Set([
  "useQuery",
  "useSuspenseQuery",
  "useQueries",
  "useInfiniteQuery",
  "useSuspenseInfiniteQuery",
]);
function bindings(file) {
  const imports = new Map();
  for (const item of file.statements) {
    if (!ts.isImportDeclaration(item) || item.importClause?.isTypeOnly) continue;
    const names = item.importClause?.namedBindings;
    if (!names || !ts.isNamedImports(names)) continue;
    for (const n of names.elements)
      if (!n.isTypeOnly)
        imports.set(n.name.text, {
          module: item.moduleSpecifier.text,
          name: (n.propertyName ?? n.name).text,
        });
  }
  return imports;
}
function validOptions(node) {
  return (
    node &&
    ts.isObjectLiteralExpression(node) &&
    node.properties.some((p) => {
      if (!["resolver", "validators", "validate"].includes(p.name?.text)) return false;
      const v = p.initializer;
      if (!v) return ts.isShorthandPropertyAssignment(p) || ts.isMethodDeclaration(p);
      return (
        !["null", "undefined", "false"].includes(v.getText()) &&
        (!ts.isObjectLiteralExpression(v) || v.properties.length > 0)
      );
    })
  );
}
export function boundaries(file, add) {
  const imports = bindings(file);
  return function inspect(fn) {
    const forms = [];
    let library = false,
      validator = false;
    function visit(node) {
      if (
        node !== fn &&
        (ts.isFunctionDeclaration(node) ||
          ts.isFunctionExpression(node) ||
          ts.isArrowFunction(node))
      ) {
        const name = node.name?.text ?? node.parent.name?.text;
        if (name && /^[A-Z]/.test(name)) return;
      }
      if (
        (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) &&
        node.tagName.getText() === "form"
      )
        forms.push(node);
      if (ts.isCallExpression(node)) {
        const call = node.expression.getText();
        const ref = imports.get(call);
        if (
          libraries.has(ref?.module) &&
          ["useForm", "useFormContext", "useAppForm"].includes(ref.name)
        ) {
          library = true;
          validator ||= validOptions(node.arguments[0]);
        }
        if (
          (call === "register" || call.endsWith(".register")) &&
          validOptions(node.arguments[1])
        )
          validator = true;
        if (
          call === "fetch" ||
          call === "window.fetch" ||
          (ref?.module === "@tanstack/react-query" &&
            queryHooks.has(ref.name) &&
            node.arguments[0] &&
            ts.isObjectLiteralExpression(node.arguments[0]))
        )
          add(
            "inline-query",
            node,
            "Extreu la petició o la configuració de la consulta fora del component.",
          );
      }
      ts.forEachChild(node, visit);
    }
    visit(fn.body);
    for (const form of forms) {
      if (!library)
        add(
          "form-library",
          form,
          "No es detecta React Hook Form ni TanStack Form. Comprova si hi ha un adaptador extern.",
        );
      if (!validator)
        add(
          "form-validator",
          form,
          "No es detecta cap validador connectat. Verifica el contracte del formulari.",
        );
    }
  };
}
