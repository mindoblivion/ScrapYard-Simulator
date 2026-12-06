/* eslint-disable */
// i18n helper (dev only). Lists user-visible English strings in the given files
// and, with --wrap, rewrites them to go through tx() from src/i18n/strings.ts.
//   node tools/i18n-extract.cjs list  <files...>   -> JSON array of source strings
//   node tools/i18n-extract.cjs wrap  <files...>   -> rewrites files in place
// Template literals become tx('Loaded {0} of {1}', [a, b]).
const ts = require('typescript');
const fs = require('fs');

const [mode, ...files] = process.argv.slice(2);
const SKIP_ATTR = new Set(['className', 'data-testid', 'key', 'type', 'role', 'id', 'htmlFor', 'name', 'src', 'href', 'inputMode', 'autoComplete', 'variant', 'testId', 'tone', 'kind', 'icon', 'size', 'color', 'fill', 'stroke', 'd', 'viewBox']);
const SKIP_CALL = new Set(['useGameStore', 'tx', 't', 'translate', 'require', 'includes', 'startsWith', 'endsWith', 'getElementById', 'querySelector', 'setProperty', 'addEventListener', 'removeEventListener', 'toLocaleString', 'toFixed', 'padStart', 'split', 'join', 'replace', 'Intl', 'NumberFormat', 'matchMedia', 'localeCompare', 'has', 'get', 'set', 'delete', 'find', 'filter', 'getComputedStyle', 'fmtKg', 'fmtMoney', 'playSfx', 'sfx', 'haptic', 'vibrate']);

function isVisible(text) {
  const s = text.trim();
  if (!s) return false;
  if (!/[A-Za-z]{2,}/.test(s)) return false;
  if (/^[a-z][a-zA-Z0-9]*$/.test(s)) return false; // identifiers / enum values
  if (/^[a-z0-9_.:-]+$/.test(s)) return false; // keys, slugs
  if (/^[a-z0-9 _-]+$/.test(s) && /-/.test(s)) return false; // class lists
  if (/^#|^rgba?\(|^\d+(px|%|ms|s)$|^var\(/.test(s)) return false;
  if (/^(M|L|C)\d/.test(s)) return false;
  return true;
}

function jsxAttrName(node) {
  for (let p = node.parent; p; p = p.parent) {
    if (ts.isJsxAttribute(p)) return p.name.getText();
    if (ts.isJsxElement(p) || ts.isJsxSelfClosingElement(p) || ts.isJsxOpeningElement(p) || ts.isBlock(p)) return null;
  }
  return null;
}

function insideFunction(node) {
  for (let p = node.parent; p; p = p.parent) if (ts.isFunctionLike(p)) return true;
  return false;
}

function skipContext(node) {
  const parent = node.parent;
  if (!insideFunction(node)) return true; // module-level tables: wrap at the use site
  if (!parent) return true;
  if (ts.isImportDeclaration(parent) || ts.isExportDeclaration(parent) || ts.isLiteralTypeNode(parent)) return true;
  if (ts.isPropertyAssignment(parent) && parent.name === node) return true;
  if (ts.isElementAccessExpression(parent)) return true;
  if (ts.isCaseClause(parent)) return true;
  if (ts.isBinaryExpression(parent) && [ts.SyntaxKind.EqualsEqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsEqualsToken, ts.SyntaxKind.EqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsToken, ts.SyntaxKind.InKeyword].includes(parent.operatorToken.kind)) return true;
  if (ts.isCallExpression(parent)) {
    const callee = parent.expression.getText();
    const last = callee.split('.').pop();
    if (SKIP_CALL.has(last) || SKIP_CALL.has(callee)) return true;
  }
  const attr = jsxAttrName(node);
  if (attr && (SKIP_ATTR.has(attr) || attr.startsWith('on') && false)) return true;
  if (attr === 'style') return true;
  // property assignments for non-visible keys: { value: 'x', kind: 'y' }
  if (ts.isPropertyAssignment(parent)) {
    const k = parent.name.getText().replace(/['"]/g, '');
    if (['value', 'kind', 'id', 'key', 'tone', 'status', 'type', 'grade', 'icon', 'color', 'className', 'testId', 'metric', 'variant'].includes(k)) return true;
  }
  // inside a type annotation
  for (let p = parent; p; p = p.parent) if (ts.isTypeNode(p) && !ts.isTypeQueryNode(p)) return true;
  return false;
}

const out = [];
for (const file of files) {
  const src = fs.readFileSync(file, 'utf8');
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const edits = [];
  const visit = (node) => {
    if (ts.isJsxText(node)) {
      const raw = node.getFullText();
      if (isVisible(raw)) {
        const text = raw.replace(/\s+/g, ' ').trim();
        const lead = raw.match(/^\s*/)[0], trail = raw.match(/\s*$/)[0];
        const keepLead = /\n/.test(lead) ? '' : lead ? ' ' : '';
        const keepTrail = /\n/.test(trail) ? '' : trail ? ' ' : '';
        out.push({ file, text });
        edits.push([node.getStart(sf, false) - (raw.length - raw.trimStart().length) + 0, node.end,
          (keepLead ? "{' '}" : '') + `{tx(${JSON.stringify(text)})}` + (keepTrail ? "{' '}" : '')]);
        // fix start: JsxText getStart includes leading trivia; use full start
        edits[edits.length - 1][0] = node.pos;
      }
      return;
    }
    if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) && isVisible(node.text) && !skipContext(node)) {
      out.push({ file, text: node.text });
      const inJsxAttr = node.parent && ts.isJsxAttribute(node.parent);
      const rep = `tx(${JSON.stringify(node.text)})`;
      edits.push([node.getStart(sf), node.end, inJsxAttr ? `{${rep}}` : rep]);
      return;
    }
    if (ts.isTemplateExpression(node) && !skipContext(node)) {
      let pat = node.head.text; const args = [];
      node.templateSpans.forEach((sp, i) => { args.push(sp.expression.getText(sf)); pat += `{${i}}` + sp.literal.text; });
      if (isVisible(pat.replace(/\{\d+\}/g, ''))) {
        out.push({ file, text: pat });
        const inJsxAttr = node.parent && ts.isJsxAttribute(node.parent);
        const rep = `tx(${JSON.stringify(pat)}, [${args.join(', ')}])`;
        edits.push([node.getStart(sf), node.end, inJsxAttr ? `{${rep}}` : rep]);
        return;
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  if (mode === 'wrap' && edits.length) {
    edits.sort((a, b) => b[0] - a[0]);
    let s = src;
    for (const [a, b, r] of edits) s = s.slice(0, a) + r + s.slice(b);
    fs.writeFileSync(file, s);
  }
}
if (mode === 'list') {
  const seen = new Map();
  for (const o of out) if (!seen.has(o.text)) seen.set(o.text, o.file.split('/').pop());
  console.log(JSON.stringify([...seen.entries()], null, 0));
}
