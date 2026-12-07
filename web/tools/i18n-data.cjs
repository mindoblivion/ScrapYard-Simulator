/* eslint-disable */
// Dev helper: visible strings held in sim data (help, guide, jobs, achievements,
// material / part / rank names, fault reasons) -> JSON array.
const ts = require('typescript'); const fs = require('fs');
const KEYS = new Set(['label', 'name', 'shortLabel', 'title', 'description', 'hint', 'action', 'touch', 'keys', 'where', 'takes', 'gives', 'finding', 'defect', 'note', 'notes', 'summary', 'faultReason', 'jamReason', 'hintTouch', 'hintKeys', 'detail', 'flavor', 'blurb']);
const files = process.argv.slice(2); const out = new Set();
const pat = (e, sf) => {
  if (ts.isStringLiteral(e) || ts.isNoSubstitutionTemplateLiteral(e)) return e.text;
  if (ts.isTemplateExpression(e)) { let p = e.head.text; e.templateSpans.forEach((s, i) => { p += `{${i}}` + s.literal.text; }); return p; }
  return null;
};
const vis = (s) => s && /[A-Za-z]{2,}/.test(s) && !/^[a-z0-9_]+$/.test(s) && s.length > 2;
for (const f of files) {
  const sf = ts.createSourceFile(f, fs.readFileSync(f, 'utf8'), ts.ScriptTarget.Latest, true);
  const v = (n) => {
    if (ts.isPropertyAssignment(n) && KEYS.has(n.name.getText(sf))) {
      let e = n.initializer;
      if (ts.isArrowFunction(e)) e = e.body;
      const add = (x) => { if (!x) return; if (ts.isConditionalExpression(x)) { add(x.whenTrue); add(x.whenFalse); return; } const p = pat(x, sf); if (vis(p)) out.add(p); };
      add(e);
    }
    if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.EqualsToken && /(faultReason|jamReason)$/.test(n.left.getText(sf))) { const p = pat(n.right, sf); if (vis(p)) out.add(p); }
    if (ts.isCallExpression(n) && n.expression.getText(sf) === 'step') n.arguments.slice(1, 4).forEach((a) => { const p = pat(a, sf); if (vis(p)) out.add(p); });
    if (ts.isVariableDeclaration(n) && n.name.getText(sf) === 'QUICK_TIPS' && n.initializer && ts.isArrayLiteralExpression(n.initializer)) n.initializer.elements.forEach((a) => { const p = pat(a, sf); if (vis(p)) out.add(p); });
    ts.forEachChild(n, v);
  };
  v(sf);
}
console.log(JSON.stringify([...out]));
