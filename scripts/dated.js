// Lists the ending's dated lines that have run out, and the facts due another look. Run: node scripts/dated.js [YYYY-MM-DD]
const { readFileSync } = require('fs'), { join } = require('path');
const src = readFileSync(join(__dirname, '../site/help/data.js'), 'utf8');
import('data:text/javascript,' + encodeURIComponent(src)).then(({ DATED, CHECK }) => {
  const day = process.argv[2] || new Date().toISOString().slice(0, 10); let due = 0;
  for (const [k, d] of Object.entries(DATED)) { const past = d.until < day; due += past; console.log(`${past ? 'RUN OUT ' : 'fine    '}${k}, last day ${d.until}${past ? `. The page now says: “${d.after}” Put in the next dates.` : ''}`) }
  for (const c of CHECK) { const past = c.look <= day; due += past; console.log(`${past ? 'LOOK    ' : 'later   '}${c.look}  ${c.what}`) }
  process.exitCode = due ? 1 : 0;
});
