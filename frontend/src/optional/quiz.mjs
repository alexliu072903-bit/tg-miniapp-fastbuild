// Optional personality-quiz example; no network, platform state, or fabricated counts.
export function calculateResult(answers = {}, scoringMatrix = {}, types = {}, specialRules = {}) {
  const codes = Object.keys(types);
  if (!codes.length) return null;
  const scores = Object.fromEntries(codes.map(code => [code, 0]));
  let contributions = 0;
  for (const [question, option] of Object.entries(answers)) {
    const entry = scoringMatrix[question]?.[option];
    if (!entry) continue;
    for (const [code, weight] of [[entry.primary, 2], [entry.secondary, 1]]) {
      if (Object.hasOwn(scores, code)) { scores[code] += weight; contributions += 1; }
    }
  }
  if (!contributions) return null;
  const { superTypes = [], superThreshold = 6, minScore = {} } = specialRules;
  const eligible = codes.filter(code => scores[code] >= (minScore[code] ?? 0));
  if (!eligible.length) return null;
  const supers = eligible.filter(code => superTypes.includes(code) && scores[code] >= superThreshold);
  const pool = supers.length ? supers : eligible;
  const highest = Math.max(...pool.map(code => scores[code]));
  const tied = pool.filter(code => scores[code] === highest);
  const lastQuestion = Object.keys(answers).at(-1);
  const lastPrimary = scoringMatrix[lastQuestion]?.[answers[lastQuestion]]?.primary;
  // A tiebreaker can choose only among the tied eligible highest scorers.
  return types[tied.includes(lastPrimary) ? lastPrimary : tied[0]];
}

export const demoTypes = { A: { code: 'A', name: 'Explorer' }, B: { code: 'B', name: 'Builder' } };
export const demoMatrix = { Q1: { A: { primary: 'A', secondary: 'B' }, B: { primary: 'B', secondary: 'A' } } };
