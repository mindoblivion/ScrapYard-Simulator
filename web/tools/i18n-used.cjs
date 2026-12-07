/* eslint-disable */
// Dev helper + used by the coverage test logic: every tx("...") literal in the given files.
const fs = require('fs');
const out = new Set();
for (const f of process.argv.slice(2)) {
  const s = fs.readFileSync(f, 'utf8');
  for (const m of s.matchAll(/\btx\(\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/g)) out.add(JSON.parse(m[1][0] === "'" ? '"' + m[1].slice(1, -1).replace(/"/g, '\\"').replace(/\\'/g, "'") + '"' : m[1]));
}
console.log(JSON.stringify([...out]));
