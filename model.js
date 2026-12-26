// Binary term frequency keeps a repeated word from dominating a match.
function features(text, mode) {
  const words = text.toLowerCase().match(/[a-z0-9]+/g) || [];
  if (mode === 'words') return new Set(words);
  const grams = new Set();
  for (const word of words) {
    const token = '^' + word + '$';
    for (let n = 2; n <= 4; n++) {
      for (let i = 0; i + n <= token.length; i++) grams.add(token.slice(i, i+n));
    }
  }
  return grams;
}

function train(rows, mode) {
  const df = new Map();
  for (const [text] of rows) {
    for (const f of features(text, mode)) df.set(f, (df.get(f) || 0) + 1);
  }
  function vector(text) {
    const v = new Map();
    for (const f of features(text, mode)) {
      if (df.has(f)) v.set(f, 1 + Math.log((rows.length+1)/(df.get(f)+1)));
    }
    const norm = Math.hypot(...v.values());
    for (const [f, w] of v) v.set(f, w/norm);
    return v;
  }
  const examples = rows.map(([text, label]) => ({text, label, v:vector(text)}));
  return function classify(text) {
    const q = vector(text);
    const groups = new Map();
    for (const row of examples) {
      let score = 0;
      for (const [f, w] of row.v) score += (q.get(f) || 0)*w;
      if (!groups.has(row.label)) groups.set(row.label, []);
      groups.get(row.label).push({text:row.text, score});
    }
    const ranks = [];
    for (const [label, matches] of groups) {
      const top = matches.sort((a,b) => b.score-a.score).slice(0,3);
      const score = top.reduce((sum, m) => sum+m.score, 0)/3;
      ranks.push({label, score, top});
    }
    ranks.sort((a,b) => b.score-a.score);
    const best = ranks[0];
    const unsure = best.score < 0.18 || best.score-ranks[1].score < 0.04;
    return {label:best.score ? best.label : 'Unknown', ranks, unsure};
  };
}
if (typeof module !== 'undefined') module.exports = {train, features};
