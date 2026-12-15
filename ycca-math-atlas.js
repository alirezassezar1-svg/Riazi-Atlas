// ابزار دانش ریاضی اطلس: جست‌وجوی محلی با ارجاع به منبع و خودداری وقتی مطمئن نیست.
// Offline math-knowledge tool (VOID contract: claims, evidence, conflicts, confidence, meta).
const norm = (s) => String(s || '').toLowerCase().replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[\u064B-\u0652]/g, '').replace(/[‌_\-]/g, ' ').replace(/[^\p{L}\p{N}^=+ ]/gu, ' ').replace(/\s+/g, ' ').trim();
const STOP = new Set(['و', 'در', 'از', 'به', 'را', 'که', 'چیست', 'یعنی', 'قضیه', 'تعریف', 'the', 'of', 'what', 'is', 'a', 'an', 'theorem', 'define']);
const tokens = (s) => norm(s).split(' ').filter((t) => t.length > 1 && !STOP.has(t));

export async function loadAtlas(url = './atlas-knowledge.json') {
  if (typeof process !== 'undefined' && process.versions?.node && !globalThis.document) return JSON.parse((await import('node:fs')).readFileSync(url, 'utf8'));
  return (await fetch(url)).json(); // same-origin file only
}

export function createAtlasTool(data) {
  const index = data.concepts.map((c) => ({
    c,
    names: [c.nameFa, c.nameEn, ...(c.altNames || []).flatMap((a) => [a.fa, a.en])].filter(Boolean).map(norm),
    body: tokens([c.notation, c.formalDefinition?.fa, c.formalDefinition?.en, ...(c.theorems || []).flatMap((t) => [t.name?.fa, t.name?.en]), ...(c.formulas || []).flatMap((f) => [f.label?.fa, f.label?.en])].join(' ')),
  }));
  return {
    id: 'math.atlas',
    search(query, k = 3) {
      const q = norm(query), qt = tokens(query);
      const scored = index.map(({ c, names, body }) => {
        let s = 0;
        for (const n of names) {
          if (q === n) s = Math.max(s, 10);
          else if (n && (q.includes(n) || n.includes(q)) && q.length > 2) s = Math.max(s, 7);
        }
        const hits = qt.filter((t) => body.includes(t) || names.some((n) => n.split(' ').includes(t))).length;
        return { c, score: s + (qt.length ? (3 * hits) / qt.length : 0) };
      }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, k);
      const best = scored[0]?.score || 0;
      const confidence = Math.min(1, best / 10);
      if (best < 3) return { claims: [], evidence: [], conflicts: [], confidence: 0, meta: { tool: 'math.atlas', abstained: true, reason: 'no_match' } };
      return {
        claims: scored.map(({ c }) => ({
          text: `${c.nameFa} (${c.nameEn}): ${c.formalDefinition?.fa || ''}`,
          formulas: (c.formulas || []).map((f) => f.readable),
          theorems: (c.theorems || []).map((t) => `${t.name?.fa}: ${t.statement?.fa}`),
          evidence: `ev:atlas:${c.id}`,
        })),
        evidence: scored.map(({ c }) => ({ id: `ev:atlas:${c.id}`, source: 'VOID Mathematical Atlas', concept: c.nameEn })),
        conflicts: [],
        confidence,
        meta: { tool: 'math.atlas', abstained: false, scores: scored.map((x) => +x.score.toFixed(2)) },
      };
    },
  };
}
