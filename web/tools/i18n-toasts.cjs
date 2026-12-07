/* eslint-disable */
// Dev helper: list toast message templates in store/sim files ({0}, {1} for ${...}).
const ts = require('typescript'); const fs = require('fs');
const out = new Set();
for (const file of process.argv.slice(2)) {
  const sf = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
  const take = (e) => {
    if (!e) return;
    if (ts.isParenthesizedExpression(e)) return take(e.expression);
    if (ts.isConditionalExpression(e)) { take(e.whenTrue); take(e.whenFalse); return; }
    if (ts.isStringLiteral(e) || ts.isNoSubstitutionTemplateLiteral(e)) { out.add(e.text); return; }
    if (ts.isTemplateExpression(e)) { let p = e.head.text; e.templateSpans.forEach((s, i) => { p += `{${i}}` + s.literal.text; }); out.add(p); return; }
    if (ts.isBinaryExpression(e) && e.operatorToken.kind === ts.SyntaxKind.PlusToken) { out.add('[concat] ' + e.getText(sf).slice(0, 120)); return; }
  };
  const v = (n) => {
    if (ts.isCallExpression(n)) { const c = n.expression.getText(sf).split('.').pop(); if (c === 'showToast' || c === 'enqueueToast' || c === 'toast') take(n.arguments[0]); }
    if (ts.isPropertyAssignment(n) && n.name.getText(sf) === 'toastMessage') take(n.initializer);
    ts.forEachChild(n, v);
  };
  v(sf);
}
console.log(JSON.stringify([...out], null, 0));
