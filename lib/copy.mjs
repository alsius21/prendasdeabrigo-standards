import ts from "typescript";
const attributes = new Set([
  "title",
  "alt",
  "placeholder",
  "aria-label",
  "aria-description",
  "aria-valuetext",
  "aria-roledescription",
  "label",
  "description",
  "helperText",
  "errorMessage",
  "closeLabel",
  "defaultMessage",
]);
const hasText = (text) => /\p{L}/u.test(text.replace(/&(?:\w+|#\d+);/g, " "));
function literal(node) {
  if (!node) return false;
  if (ts.isStringLiteralLike(node) || ts.isJsxText(node)) return hasText(node.text);
  if (ts.isTemplateExpression(node))
    return (
      hasText(node.head.text) || node.templateSpans.some((s) => hasText(s.literal.text))
    );
  if (ts.isConditionalExpression(node))
    return literal(node.whenTrue) || literal(node.whenFalse);
  if (ts.isBinaryExpression(node)) {
    const op = node.operatorToken.kind;
    if (op === ts.SyntaxKind.AmpersandAmpersandToken) return literal(node.right);
    if (
      [
        ts.SyntaxKind.PlusToken,
        ts.SyntaxKind.BarBarToken,
        ts.SyntaxKind.QuestionQuestionToken,
      ].includes(op)
    )
      return literal(node.left) || literal(node.right);
  }
  if (
    ts.isParenthesizedExpression(node) ||
    ts.isJsxExpression(node) ||
    ts.isAsExpression(node)
  )
    return literal(node.expression);
  return false;
}
export function inspectCopy(node, add) {
  let value = node;
  if (ts.isJsxAttribute(node)) {
    if (!attributes.has(node.name.text)) return;
    value = node.initializer;
  } else if (ts.isJsxText(node) || ts.isJsxExpression(node)) {
    const parent = node.parent;
    if (!ts.isJsxElement(parent) && !ts.isJsxFragment(parent)) return;
    if (
      ts.isJsxElement(parent) &&
      ["style", "script"].includes(parent.openingElement.tagName.getText())
    )
      return;
  } else return;
  if (literal(value))
    add(
      "hardcoded-copy",
      node,
      "Mou el text de la interfície al catàleg de traduccions.",
      "error",
    );
}
