const get = id => document.getElementById(id);
const words = train(corpus.train, 'words');
const grams = train(corpus.train, 'grams');
const box = get('message');

function card(name, prediction) {
  const {label, ranks, unsure} = prediction;
  const bars = ranks.slice(0,3).map(r => `
    <div class="row"><span>${r.label}</span><b>${r.score.toFixed(3)}</b></div>
    <div class="bar"><i style="width:${r.score*100}%"></i></div>`).join('');
  const match = label === 'Unknown' ? 'No shared features' : ranks[0].top[0].text;
  return `<article><small>${name}</small>
    <div class="row"><h2>${label}</h2>${unsure ? '<mark>Review</mark>' : ''}</div>
    ${bars}<footer><small>Nearest example</small><blockquote>${match}</blockquote></footer></article>`;
}

function loadMessage(text) {
  box.value = text;
  update();
  box.focus();
}

function addButton(container, title, action) {
  const b = document.createElement('button');
  b.textContent = title;
  b.onclick = action;
  container.appendChild(b);
}

function update() {
  const text = box.value;
  const prediction = grams(text);
  get('result').innerHTML = card('01 / Whole words', words(text)) +
                           card('02 / Character fragments', prediction);
  const tokens = text.trim().split(/\s+/).filter(Boolean);
  const target = prediction.ranks[0];
  get('impact').textContent = '';
  get('why').textContent = prediction.label === 'Unknown' ? 'Try a campus question.' :
    'Change in the fragment score for ' + target.label + ' if you remove each word. Click a word to remove it.';
  if (prediction.label === 'Unknown') return;
  tokens.forEach((word, i) => {
    const rest = tokens.filter((_, j) => j !== i).join(' ');
    const next = grams(rest).ranks.find(r => r.label === target.label);
    const delta = next.score - target.score;
    const sign = delta > 0 ? '+' : '';
    addButton(get('impact'), word + '  ' + sign + delta.toFixed(3), () => loadMessage(rest));
  });
}

let version = 0;
function showTests(n) {
  version = n;
  get('original').className = n ? '' : 'active';
  get('noisy').className = n ? 'active' : '';
  const table = get('cases');
  table.textContent = '';
  let wordHits = 0, gramHits = 0;
  corpus.test.forEach(([message, expected], i) => {
    const text = n ? corpus.stress[i] : message;
    const a = words(text).label, b = grams(text).label;
    if (a === expected) wordHits++;
    if (b === expected) gramHits++;
    if (get('errors').checked && a === expected && b === expected) return;
    const row = table.insertRow();
    addButton(row.insertCell(), text, () => loadMessage(text));
    for (const label of [expected,a,b]) {
      const cell = row.insertCell();
      cell.textContent = label;
      if (label !== expected) cell.className = 'miss';
    }
  });
  const total = corpus.test.length;
  get('total').textContent = 'Words ' + wordHits + '/' + total + '    ·    Fragments ' + gramHits + '/' + total;
}

for (const [name,index] of [['Room',7],['Transport',10],['Lost item',15],['Notes',20],['Team',26]]) {
  addButton(get('samples'), name, () => loadMessage(corpus.test[index][0]));
}
box.oninput = update;
get('damage').onclick = () => loadMessage(box.value.replace(/[a-z0-9]{4,}/gi,w => w.slice(0,2)+w.slice(3)));
get('original').onclick = () => showTests(0);
get('noisy').onclick = () => showTests(1);
get('errors').onchange = () => showTests(version);
update();
showTests(0);
