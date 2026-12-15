import { loadAtlas, createAtlasTool } from './ycca-math-atlas.js';
const tool = createAtlasTool(await loadAtlas('./atlas-knowledge.json'));
const T = [['قضیهٔ کوچک فرما چیست؟', 'fermat|euler|modular'], ["Euler's totient theorem", 'modular'], ['حساب پیمانه‌ای', 'modular'], ['دستور پخت قورمه‌سبزی', null], ['آب‌وهوای فردا', null]];
let ok = 0;
for (const [q, want] of T) {
  const r = tool.search(q);
  const top = r.evidence[0]?.id || null;
  const pass = want === null ? r.meta.abstained : new RegExp(want, 'i').test(top || '');
  console.log(pass ? 'PASS' : 'FAIL', q, '→', top, r.confidence.toFixed(2));
  ok += pass;
}
console.log(`${ok}/${T.length}`);
process.exitCode = ok === T.length ? 0 : 1;
