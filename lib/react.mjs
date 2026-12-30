import { inspectCopy } from "./copy.mjs";
import ts from "typescript";
import { boundaries } from "./boundaries.mjs";

const messages = {
  "static-render": "Extreu aquesta estructura estàtica fora del component.",
  "static-part": "Extreu només la part estàtica del descriptor fora del component.",
  "many-state": "Revisa si cada estat viu al component més proper que el necessita.",
  "long-component": "Considera dividir aquest component de més de 150 línies.",
  "intl-render": "Extreu o reutilitza el formatador Intl fora del renderitzat.",
  "review-effect": "Revisa si aquest efecte és necessari.",
  "review-callback": "Revisa si cal memoritzar aquest callback.",
  "trivial-memo": "Aquesta memorització sembla trivial; revisa si és necessària.",
  "manual-memo": "Revisa la memoització manual amb React Compiler.",
};

const isFunction = (node) =>
  ts.isFunctionDeclaration(node) ||
  ts.isFunctionExpression(node) ||
  ts.isArrowFunction(node);
const unwrap = (node) => {
  while (
    ts.isParenthesizedExpression(node) ||
    ts.isAsExpression(node) ||
    ts.isTypeAssertionExpression(node) ||
    ts.isSatisfiesExpression(node) ||
    ts.isNonNullExpression(node)
  )
    node = node.expression;
  return node;
};

function isStatic(node) {
  node = unwrap(node);
  if (
    ts.isStringLiteralLike(node) ||
    ts.isNumericLiteral(node) ||
    ts.isBigIntLiteral(node) ||
    [
      ts.SyntaxKind.TrueKeyword,
      ts.SyntaxKind.FalseKeyword,
      ts.SyntaxKind.NullKeyword,
    ].includes(node.kind)
  )
    return true;
  if (ts.isPrefixUnaryExpression(node)) return isStatic(node.operand);
  if (ts.isArrayLiteralExpression(node))
    return node.elements.every(
      (element) => !ts.isSpreadElement(element) && isStatic(element),
    );
  if (ts.isObjectLiteralExpression(node))
    return node.properties.every(
      (property) =>
        ts.isPropertyAssignment(property) &&
        !ts.isComputedPropertyName(property.name) &&
        isStatic(property.initializer),
    );
  return false;
}

function mixedImage(node) {
  if (!ts.isObjectLiteralExpression(node)) return false;
  const image = node.properties.some(
    (p) =>
      ts.isPropertyAssignment(p) &&
      ["src", "srcSet"].includes(p.name.text) &&
      isStatic(p.initializer),
  );
  return (
    image &&
    node.properties.some(
      (p) =>
        p.name?.text === "alt" &&
        (ts.isShorthandPropertyAssignment(p) ||
          (ts.isPropertyAssignment(p) && !isStatic(p.initializer))),
    )
  );
}

function hasJsx(node) {
  let found = false;
  function visit(child) {
    if (found || (child !== node && isFunction(child))) return;
    if (
      ts.isJsxElement(child) ||
      ts.isJsxSelfClosingElement(child) ||
      ts.isJsxFragment(child)
    )
      found = true;
    else ts.forEachChild(child, visit);
  }
  visit(node);
  return found;
}

export function analyze(fileName, source, { compiler = false, check = false } = {}) {
  const kind = fileName.endsWith(".tsx")
    ? ts.ScriptKind.TSX
    : fileName.endsWith(".jsx")
      ? ts.ScriptKind.JSX
      : fileName.endsWith(".js") || fileName.endsWith(".mjs")
        ? ts.ScriptKind.JS
        : ts.ScriptKind.TS;
  const file = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, kind);
  const externalProps = new Set();
  const hooks = new Map();
  const namespaces = new Set();
  for (const statement of file.statements) {
    if (
      ts.isImportDeclaration(statement) &&
      /\.types(?:\.[cm]?[jt]s)?$/.test(statement.moduleSpecifier.text)
    ) {
      const bindings = statement.importClause?.namedBindings;
      if (bindings && ts.isNamedImports(bindings))
        for (const item of bindings.elements) {
          if ((item.propertyName ?? item.name).text.endsWith("Props"))
            externalProps.add(item.name.text);
        }
    }
    if (
      !ts.isImportDeclaration(statement) ||
      statement.moduleSpecifier.text !== "react" ||
      !statement.importClause ||
      statement.importClause.isTypeOnly
    )
      continue;
    const clause = statement.importClause;
    if (clause.name) namespaces.add(clause.name.text);
    if (clause.namedBindings && ts.isNamespaceImport(clause.namedBindings))
      namespaces.add(clause.namedBindings.name.text);
    if (clause.namedBindings && ts.isNamedImports(clause.namedBindings)) {
      for (const specifier of clause.namedBindings.elements)
        if (!specifier.isTypeOnly)
          hooks.set(specifier.name.text, (specifier.propertyName ?? specifier.name).text);
    }
  }
  const findings = [];
  const line = (node) => file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1;
  function add(rule, node, message = messages[rule], severity = "warning") {
    findings.push({
      rule,
      line: line(node),
      message,
      severity,
      pos: node.getStart(file),
    });
  }
  const inspectBoundaries = boundaries(file, add);
  function inspectComponent(fn) {
    if (!fn.body || !hasJsx(fn.body)) return;
    const props = fn.parameters[0]?.type;
    if (
      props &&
      ts.isTypeReferenceNode(props) &&
      externalProps.has(props.typeName.getText(file))
    )
      add(
        "colocate-props",
        props,
        "Declara les props al fitxer del component. Separa només els contractes compartits.",
        "error",
      );
    inspectBoundaries(fn);
    if (
      file.getLineAndCharacterOfPosition(fn.end - 1).line -
        file.getLineAndCharacterOfPosition(fn.getStart(file)).line +
        1 >
      150
    )
      add("long-component", fn);
    const shadowed = new Set();
    function binding(name) {
      if (ts.isIdentifier(name)) shadowed.add(name.text);
      else if (ts.isObjectBindingPattern(name) || ts.isArrayBindingPattern(name))
        for (const part of name.elements)
          if (ts.isBindingElement(part)) binding(part.name);
    }
    for (const param of fn.parameters) binding(param.name);
    function collect(node) {
      if (node !== fn.body && isFunction(node)) {
        if (ts.isFunctionDeclaration(node) && node.name) binding(node.name);
        return;
      }
      if (ts.isVariableDeclaration(node)) binding(node.name);
      ts.forEachChild(node, collect);
    }
    collect(fn.body);
    function hookName(expression) {
      if (ts.isIdentifier(expression) && !shadowed.has(expression.text))
        return hooks.get(expression.text);
      if (
        ts.isPropertyAccessExpression(expression) &&
        ts.isIdentifier(expression.expression) &&
        namespaces.has(expression.expression.text) &&
        !shadowed.has(expression.expression.text)
      )
        return expression.name.text;
    }
    if (ts.isBlock(fn.body))
      for (const statement of fn.body.statements) {
        if (
          !ts.isVariableStatement(statement) ||
          !(statement.declarationList.flags & ts.NodeFlags.Const)
        )
          continue;
        for (const declaration of statement.declarationList.declarations) {
          if (!declaration.initializer) continue;
          const value = unwrap(declaration.initializer);
          if (
            !(ts.isArrayLiteralExpression(value) || ts.isObjectLiteralExpression(value))
          )
            continue;
          if (isStatic(value)) add("static-render", declaration);
          else if (
            (ts.isArrayLiteralExpression(value) ? value.elements : [value]).some(
              mixedImage,
            )
          )
            add("static-render", declaration, messages["static-part"]);
        }
      }
    let states = 0;
    function visit(node) {
      if (node !== fn.body && isFunction(node)) return;
      if (ts.isCallExpression(node)) {
        const name = hookName(node.expression);
        if (name === "useState" && ++states === 5) add("many-state", node);
        if (name === "useEffect") add("review-effect", node);
        if (name === "useCallback")
          add(compiler ? "manual-memo" : "review-callback", node);
        if (name === "useMemo") {
          if (compiler) add("manual-memo", node);
          else {
            const callback = node.arguments[0];
            if (
              callback &&
              (ts.isArrowFunction(callback) || ts.isFunctionExpression(callback)) &&
              !ts.isBlock(callback.body) &&
              (isStatic(callback.body) || ts.isIdentifier(callback.body))
            )
              add("trivial-memo", node);
          }
        }
      }
      if (
        ts.isNewExpression(node) &&
        ts.isPropertyAccessExpression(node.expression) &&
        ts.isIdentifier(node.expression.expression) &&
        node.expression.expression.text === "Intl" &&
        !shadowed.has("Intl") &&
        [
          "Collator",
          "DateTimeFormat",
          "DisplayNames",
          "ListFormat",
          "NumberFormat",
          "PluralRules",
          "RelativeTimeFormat",
          "Segmenter",
        ].includes(node.expression.name.text)
      )
        add("intl-render", node);
      ts.forEachChild(node, visit);
    }
    visit(fn.body);
  }
  function walk(node) {
    inspectCopy(node, add);
    if (
      check &&
      (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) &&
      node.tagName.getText() === "img" &&
      !node.attributes.properties.some(
        (p) => ts.isJsxSpreadAttribute(p) || p.name?.text === "alt",
      )
    )
      add(
        "alt-text",
        node,
        "Cal un atribut alt, buit si la imatge és decorativa.",
        "error",
      );
    if (
      ts.isJsxAttribute(node) &&
      node.name.text === "className" &&
      node.initializer &&
      ts.isJsxExpression(node.initializer)
    ) {
      const x = node.initializer.expression;
      if (
        x &&
        ts.isTemplateExpression(x) &&
        [x.head, ...x.templateSpans.slice(0, -1).map((s) => s.literal)].some((part) =>
          /(?:^|\s)(?:[\w-]+:)*(?:text|bg|border|ring|fill|stroke|shadow|opacity)-[\w-]*$/.test(
            part.text,
          ),
        )
      )
        add(
          "dynamic-utility",
          node,
          "Escriu les classes senceres perquè Tailwind les pugui detectar.",
        );
    }
    if (
      ts.isVariableDeclaration(node) &&
      node.initializer &&
      ts.isIdentifier(node.name)
    ) {
      const value = unwrap(node.initializer);
      if (
        ts.isObjectLiteralExpression(value) &&
        value.properties.length >= 2 &&
        value.properties.every(
          (p) =>
            ts.isPropertyAssignment(p) &&
            ts.isStringLiteralLike(p.initializer) &&
            /(?:^|\s)(?:[\w-]+:)*(?:text|bg|border|ring|fill|stroke|shadow|opacity)-[\w-]+/.test(
              p.initializer.text,
            ),
        )
      ) {
        add(
          "state-class-map",
          node,
          "Encapsula les variants al component visual amb tokens semàntics o atributs data-*.",
        );
      }
    }
    if (ts.isAsExpression(node) || ts.isTypeAssertionExpression(node)) {
      const target = node.type.getText(file);
      const chained =
        ts.isAsExpression(node.expression) ||
        ts.isTypeAssertionExpression(node.expression);
      if (
        target !== "const" &&
        !ts.isAsExpression(node.parent) &&
        !ts.isTypeAssertionExpression(node.parent)
      ) {
        add(
          "type-assertion",
          node,
          "Evita forçar el tipus. Utilitza inferència, satisfies o valida el valor.",
          chained || target === "any" ? "error" : "warning",
        );
      }
    }
    if (isFunction(node)) {
      const name =
        node.name?.text ??
        (ts.isVariableDeclaration(node.parent) && ts.isIdentifier(node.parent.name)
          ? node.parent.name.text
          : undefined);
      if (name && name[0] >= "A" && name[0] <= "Z") inspectComponent(node);
    }
    ts.forEachChild(node, walk);
  }
  walk(file);
  return findings
    .sort((a, b) => a.pos - b.pos)
    .map(({ pos: _pos, ...finding }) => finding);
}
