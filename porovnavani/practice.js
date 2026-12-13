const M = Matika;
const byId = id => document.getElementById(id);
const form = byId('practice');
const next = byId('next');
const feedback = byId('feedback');
const picture = byId('picture');
const selected = new Set();
const numberDisplay = byId('numberDisplay');
const keypad = byId('keypad');
const practiceArea = byId('practiceArea');
const comparisonStart = byId('comparisonStart');
let digits = '';
let copyAnswer = false;
let locked = false;
let advanceTimer;

picture.addEventListener('click', event => {
  const button = event.target.closest('button[data-value]');
  if (!button || locked) return;
  const value = button.dataset.value;
  const wasSelected = selected.has(value);
  if (!round[index].multi) selected.clear();
  if (wasSelected) selected.delete(value);
  else selected.add(value);
  for (const option of picture.querySelectorAll('button')) {
    option.setAttribute('aria-pressed', String(selected.has(option.dataset.value)));
  }
});
const profile = M.current();
const visualPage = new URLSearchParams(location.search).get('mode') === 'obrazky';
const comparisonModes = byId('comparisonModes');
let comparisonMode = 'single';

comparisonStart.hidden = visualPage;
practiceArea.classList.toggle('comparison-practice', !visualPage);
byId('changeMode').hidden = visualPage;
byId('visualModes').hidden = !visualPage;
if (visualPage) {
  byId('pageTitle').textContent = 'Slovní úlohy s obrázkem';
  document.title = 'Slovní úlohy s obrázkem · Matika';
}

function randomInteger(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

const people = [
  { name: 'Ema', own: 'Emina' },
  { name: 'Adam', own: 'Adamova' },
  { name: 'Klára', own: 'Klářina' },
  { name: 'Petr', own: 'Petrova' },
  { name: 'Tereza', own: 'Terezina' },
  { name: 'David', own: 'Davidova' },
];

function namesForQuestion() {
  const offset = randomInteger(0, people.length - 1);
  return [0, 1, 2].map(step => people[(offset + step) % people.length]);
}

function pointUnit(value) {
  return value === 1 ? 'bod' : value >= 2 && value <= 4 ? 'body' : 'bodů';
}

function pointCount(value) {
  return `${value} ${pointUnit(value)}`;
}

function comparisonStory(phrase, left, right, amount) {
  const a = left.name;
  const b = right.name;
  if (/násob/.test(phrase)) {
    const factor = phrase.replace(/násob(?:kem|ek|ný)$/, 'násobek');
    return [`${a} má ${factor} počtu bodů, které má ${b}.`, '${name} má ${points}.', 'Kolik bodů má'];
  }
  if (/(?:rychleji|pomaleji)$/.test(phrase)) {
    return [`${a} běží ${phrase} než ${b}.`, '${name} uběhne za minutu ${value} metrů.', 'Kolik metrů za minutu uběhne'];
  }
  if (phrase.endsWith('déle') || /minut|hodin/.test(phrase)) {
    const words = phrase.endsWith('déle') ? phrase : phrase.replace(/delší$/, 'déle').replace(/kratší$/, 'kratší dobu');
    return [`${a} běží ${words} než ${b}.`, '${name} běží ${value} minut.', 'Kolik minut běží'];
  }
  if (/(?:dražší|levnější)$/.test(phrase)) {
    return [`${left.own} kniha je ${phrase} než ${right.own.toLowerCase()}.`, '${own} kniha stojí ${value} Kč.', 'Kolik korun stojí kniha, kterou má'];
  }
  if (/(?:delší|kratší|vyšší|nižší)$/.test(phrase) || /\b(?:cm2?|km|metrů)\b/.test(phrase)) {
    const unit = /cm2/.test(phrase) ? 'cm²' : /\bkm\b/.test(phrase) ? 'km' : /metrů/.test(phrase) ? 'm' : 'cm';
    const subject = unit === 'cm²' ? 'plocha' : /(?:vyšší|nižší)$/.test(phrase) ? 'věž' : unit === 'km' || unit === 'm' ? 'trasa' : 'stuha';
    const measure = unit === 'cm²' ? 'Jaký obsah má' : subject === 'věž' ? 'Jak je vysoká' : 'Jak je dlouhá';
    const known = unit === 'cm²' ? '${own} plocha má obsah ${value} ' : '${own} ' + subject + ' měří ${value} ';
    const words = phrase.replace(/cm2/g, 'cm²').replace(/víc(?:e)?$/, 'delší').replace(/méně$/, 'kratší');
    return [`${left.own} ${subject} je ${words} než ${right.own.toLowerCase()}.`, known + unit + '.', measure, subject, unit];
  }
  const words = phrase.replace(/větší$/, 'více').replace(/menší$/, 'méně');
  const simpleDifference = words.match(/^o (\d+|dva|jednoho?) (více?|méně)$/);
  if (simpleDifference) {
    const direction = simpleDifference[2];
    return [`${a} má o ${pointCount(amount)} ${direction} než ${b}.`, '${name} má ${points}.', 'Kolik bodů má'];
  }
  const pointComparison = /^\S+krát (?:více?|méně|tolik)$/.test(words)
    || /^o (?:jednu )?(?:polovinu|třetinu|čtvrtinu|pětinu|šestinu|sedminu|osminu|devítinu|desetinu) (?:více?|méně)$/.test(words);
  const join = words.endsWith('tolik') ? 'co' : 'než';
  return [`${a} má ${words}${pointComparison ? ' bodů' : ''} ${join} ${b}.`,
    pointComparison ? '${name} má ${points}.' : '${name} jich má ${value}.',
    pointComparison ? 'Kolik bodů má' : 'Kolik jich má'];
}

function makeQuestion(source, askA) {
  const { kind, amount, less, phrase } = source;
  const [left, right] = namesForQuestion();
  if (kind === 'askDifference' || kind === 'askMultiple') {
    const smaller = randomInteger(3, 10);
    const change = randomInteger(2, 6);
    const multiple = kind === 'askMultiple';
    const larger = multiple ? smaller * change : smaller + change;
    const a = less ? smaller : larger;
    const b = less ? larger : smaller;
    const direction = less ? 'méně' : 'víc';
    return {
      statement: `${left.name} má ${pointCount(a)}. ${right.name} má ${pointCount(b)}.`,
      question: !multiple && !less
        ? `O kolik se liší počty bodů, které mají ${left.name} a ${right.name}?`
        : `${multiple ? 'Kolikrát' : 'O kolik'} ${direction} bodů má ${left.name} než ${right.name}?`,
      target: multiple ? 'Násobek' : 'Rozdíl',
      operation: multiple ? 'Dělení' : 'Odčítání',
      expected: change,
      explanation: multiple ? `${larger} ÷ ${smaller} = ${change}` : `${larger} − ${smaller} = ${change}`
    };
  }

  // Start from a positive smaller quantity, then assign the roles.
  const smaller = randomInteger(4, 12);
  let b = smaller;
  let a;
  let operation;
  if (kind === 'difference') {
    const larger = smaller + amount;
    a = less ? smaller : larger;
    b = less ? larger : smaller;
    operation = askA === less ? 'Odčítání' : 'Sčítání';
  } else if (kind === 'multiple') {
    const larger = smaller * amount;
    a = less ? smaller : larger;
    b = less ? larger : smaller;
    operation = askA === less ? 'Dělení' : 'Násobení';
  } else {
    b *= amount;
    a = b + (less ? -1 : 1) * (b / amount);
    operation = askA ? 'Zlomek ze známého základu' : 'Dopočet základu';
  }

  const [comparison, knownTemplate, question, subject, unit] = comparisonStory(phrase, left, right, amount);
  const known = askA ? right : left;
  const sought = askA ? left : right;
  const knownValue = askA ? b : a;
  const knownText = knownTemplate.replace('${name}', known.name).replace('${own}', known.own).replace('${value}', knownValue).replace('${points}', pointCount(knownValue));
  const statement = Math.random() < 0.5 ? `${comparison}\n${knownText}` : `${knownText}\n${comparison}`;
  return {
    statement,
    question: subject ? `${question} ${sought.own.toLowerCase()} ${subject} (${unit})?` : `${question} ${sought.name}?`,
    target: askA ? 'Porovnávaná hodnota A' : 'Základ B',
    operation,
    expected: askA ? a : b,
    explanation: `${left.name}: ${a}. ${right.name}: ${b}.`
  };
}

// Build from the middle value so even a „krát méně“ relation has a whole-number result.
function makeChain(leftKind, rightKind, askA) {
  function chooseRelation(kind) {
    return {
      kind,
      amount: kind === 'multiple' ? randomInteger(2, 4) : randomInteger(2, 7),
      less: Math.random() < 0.5
    };
  }

  function valueFromMiddle(relation, middle) {
    const { kind, amount, less } = relation;
    if (kind === 'difference') return middle + (less ? -amount : amount);
    return less ? middle / amount : middle * amount;
  }

  function wording(relation, reverse = false) {
    const less = reverse ? !relation.less : relation.less;
    const amount = relation.kind === 'difference' ? `o ${relation.amount}` : `${relation.amount}krát`;
    return `${amount} ${less ? 'méně' : 'víc'}`;
  }

  function comparisonWithPoints(relation, reverse = false) {
    const less = reverse ? !relation.less : relation.less;
    const direction = less ? 'méně' : 'víc';
    return relation.kind === 'difference'
      ? `o ${pointCount(relation.amount)} ${direction}`
      : `${relation.amount}krát ${direction} bodů`;
  }

  function step(relation, reverse, from, to) {
    const less = reverse ? !relation.less : relation.less;
    const sign = relation.kind === 'difference' ? (less ? '−' : '+') : (less ? '÷' : '×');
    return `${from} ${sign} ${relation.amount} = ${to}`;
  }

  const left = chooseRelation(leftKind);
  const right = chooseRelation(rightKind);
  const divisor = relation => relation.kind === 'multiple' && relation.less ? relation.amount : 1;
  const b = randomInteger(8, 12) * divisor(left) * divisor(right);
  const a = valueFromMiddle(left, b);
  const c = valueFromMiddle(right, b);
  const [first, middle, last] = namesForQuestion().map(person => person.name);
  const ab = wording(left);
  const bc = wording(right, true);
  const family = relation => relation.kind === 'difference' ? 'rozdíl' : 'násobek';
  return {
    source: null,
    category: 'Dva navazující vztahy',
    pattern: `A má ${ab.replace(/\d+/g, 'N')} než B → B má ${bc.replace(/\d+/g, 'N')} než C`,
    statement: `${first} má ${comparisonWithPoints(left)} než ${middle}.\n${middle} má ${comparisonWithPoints(right, true)} než ${last}.\n${askA ? `${last} má ${pointCount(c)}` : `${first} má ${pointCount(a)}`}.`,
    question: `Kolik bodů má ${askA ? first : last}?`,
    target: askA ? 'A ze známého C' : 'C ze známého A',
    operation: askA ? `${family(right)} → ${family(left)}` : `${family(left)} → ${family(right)}`,
    expected: askA ? a : c,
    explanation: askA
      ? `Nejprve ${middle}: ${step(right, true, c, b)}. Pak ${first}: ${step(left, false, b, a)}.`
      : `Nejprve ${middle}: ${step(left, true, a, b)}. Pak ${last}: ${step(right, false, b, c)}.`
  };
}

function makeChainRound() {
  const cases = [];
  for (const left of ['difference', 'multiple']) {
    for (const right of ['difference', 'multiple']) {
      cases.push([left, right, true], [left, right, false], [left, right, Math.random() < 0.5]);
    }
  }
  for (let i = cases.length - 1; i > 0; i--) {
    const j = randomInteger(0, i);
    [cases[i], cases[j]] = [cases[j], cases[i]];
  }
  return cases.map(args => makeChain(...args));
}

function history() {
  return profile && M.current()?.id === profile.id ? M.load('porovnavani', {}) : {};
}

function makeRound() {
  const counts = new Map();
  for (const attempt of history().attempts || []) {
    const count = counts.get(attempt.source) || { a: 0, b: 0 };
    count[attempt.target === 'Základ B' ? 'b' : 'a']++;
    counts.set(attempt.source, count);
  }
  return CERMAT_COMPARISONS
    .map(source => {
      const { a, b } = counts.get(source.id) || { a: 0, b: 0 };
      return { source, seen: a + b, order: Math.random(), askA: a === b ? Math.random() < 0.5 : a < b };
    })
    .sort((a, b) => a.seen - b.seen || a.order - b.order)
    .slice(0, 12)
    .map(({ source, askA }) => ({ source, ...makeQuestion(source, askA) }));
}

let round, index, correct, answered;

function showQuestion() {
  const item = round[index];
  byId('progress').textContent = `${index + 1} z ${round.length}`;
  if (!visualPage) {
    byId('pfill').style.width = `${100 * index / round.length}%`;
    byId('pcount').textContent = `${index + 1} / ${round.length}`;
  }
  digits = '';
  copyAnswer = false;
  numberDisplay.className = 'answer number-display';
  numberDisplay.textContent = '';
  for (const button of keypad.querySelectorAll('button')) button.disabled = false;
  byId('statement').textContent = item.statement;
  byId('question').textContent = item.question;
  selected.clear();
  byId('diagram').hidden = !item.picture;
  byId('diagramPrompt').textContent = item.prompt || '';
  picture.innerHTML = item.picture || '';
  byId('sourceDetails').hidden = !item.source;
  if (item.source) {
    const source = byId('source');
    source.href = `${item.source.url}#page=${item.source.page}`;
    source.textContent = `CERMAT ${item.source.year} · ${item.source.sitting} · úloha ${item.source.task}`;
    byId('original').textContent = `Formulace v zadání: „${item.source.phrase}“`;
  }
  feedback.textContent = '';
  locked = false;
  next.hidden = true;
  if (visualPage) picture.querySelector('button')?.focus();
}

function startRound() {
  if (visualPage) round = makeVisualRound(byId('mode').value);
  else round = comparisonMode === 'chain' ? makeChainRound() : makeRound();
  clearTimeout(advanceTimer);
  index = 0;
  correct = 0;
  answered = 0;
  form.hidden = false;
  comparisonStart.hidden = true;
  byId('trainingProgress').hidden = visualPage;
  byId('progress').hidden = !visualPage;
  byId('summary').hidden = true;
  showQuestion();
}

function record(item, given, diagramGiven) {
  if (!profile || M.current()?.id !== profile.id) return;
  const state = history();
  const t = Date.now();
  const id = globalThis.crypto?.randomUUID?.() || `${t}-${Math.random()}`;
  const attempt = {
    id, t, source: item.source?.id || null, category: item.category || item.source.category,
    pattern: item.pattern || item.source.phrase, target: item.target, operation: item.operation,
    statement: item.statement, question: item.question, given, expected: item.expected
  };
  if (item.picture) {
    attempt.diagramGiven = diagramGiven;
    attempt.diagramExpected = item.step;
    attempt.diagramPrompt = item.prompt;
  }
  if (!M.save('porovnavani', { ...state, attempts: [...(state.attempts || []), attempt] })) {
    byId('tracking').textContent = 'Tento pokus se nepodařilo uložit.';
  }
}

function submitAnswer(given) {
  if (locked || !Number.isInteger(given)) return;
  const item = round[index];
  if (item.picture && !selected.size) {
    feedback.textContent = 'Nejdřív vyber odpověď v obrázku.';
    picture.querySelector('button').focus();
    return;
  }

  const right = given === item.expected;
  const diagramGiven = item.multi ? String(selected.size) : [...selected][0];
  const diagramRight = !item.picture || diagramGiven === item.step;
  if (right && diagramRight) correct++;
  answered++;
  record(item, given, diagramGiven);

  if (!visualPage) {
    numberDisplay.classList.add(right ? 'ok' : 'wrong');
    if (right) {
      feedback.textContent = 'Správně!';
      locked = true;
      advanceTimer = setTimeout(advance, 450);
    } else {
      feedback.textContent = `Správně je ${item.expected}. ${item.explanation} Napiš ${item.expected} a pokračuj.`;
      copyAnswer = true;
      digits = '';
    }
    return;
  }

  if (right && diagramRight) feedback.textContent = 'Správně!';
  else {
    const numberFeedback = right ? 'Výsledek je správně.' : `Výsledek je ${item.expected}.`;
    const diagramFeedback = diagramRight ? '' : item.multi
      ? `V obrázku označ ${item.step} mezer. `
      : `V obrázku vyber „${item.step}“. `;
    feedback.textContent = `${diagramFeedback}${numberFeedback} ${item.explanation}`;
  }
  for (const button of picture.querySelectorAll('button')) {
    button.disabled = true;
    if (item.multi || button.dataset.value === item.step) button.dataset.correct = '';
  }
  numberDisplay.classList.add(right ? 'ok' : 'wrong');
  for (const button of keypad.querySelectorAll('button')) button.disabled = true;
  locked = true;
  next.hidden = false;
  next.focus();
}

function advance() {
  index++;
  if (index < round.length) showQuestion();
  else finishRound();
}

function finishRound() {
  clearTimeout(advanceTimer);
  form.hidden = true;
  byId('trainingProgress').hidden = true;
  byId('progress').hidden = true;
  byId('result').textContent = `Bez chyby ${correct} z ${answered}.`;
  byId('summary').hidden = false;
  byId('again').focus();
  if (profile && M.syncConfig()) M.sync();
}

function pressKey(key) {
  if (form.hidden || locked) return;
  if (key === 'ok') {
    if (!digits) return;
    if (!copyAnswer) submitAnswer(Number(digits));
    else if (Number(digits) === round[index].expected) advance();
    else {
      digits = '';
      numberDisplay.textContent = '';
    }
    return;
  }
  if (copyAnswer) numberDisplay.className = 'answer number-display copy';
  if (key === 'del') digits = digits.slice(0, -1);
  else if (digits.length < 4) digits += key;
  numberDisplay.textContent = digits;
}

form.addEventListener('submit', event => {
  event.preventDefault();
  pressKey('ok');
});
next.addEventListener('click', advance);
keypad.addEventListener('click', event => {
  const button = event.target.closest('button[data-k]');
  if (button) pressKey(button.dataset.k);
});
document.addEventListener('keydown', event => {
  if (form.hidden || event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return;
  const key = event.key;
  if (event.target.closest('select, input, textarea')) return;
  if (key === 'Enter' && event.target.closest('button:not([data-k]), a, summary')) return;
  if (/^[0-9]$/.test(key)) pressKey(key);
  else if (key === 'Backspace') pressKey('del');
  else if (key === 'Enter') pressKey('ok');
  else return;
  event.preventDefault();
});
byId('quitRound').addEventListener('click', finishRound);
byId('changeMode').addEventListener('click', () => {
  byId('summary').hidden = true;
  comparisonStart.hidden = false;
  byId('begin').focus();
});
byId('begin').addEventListener('click', startRound);

if (!profile) {
  byId('tracking').textContent = 'Pro ukládání výsledků vyber svůj profil v Matice.';
}
comparisonModes.addEventListener('click', event => {
  const button = event.target.closest('button[data-mode]');
  if (!button || button.dataset.mode === comparisonMode) return;
  comparisonMode = button.dataset.mode;
  for (const option of comparisonModes.querySelectorAll('button')) {
    option.setAttribute('aria-pressed', String(option === button));
  }
});
byId('mode').addEventListener('change', startRound);
byId('again').addEventListener('click', startRound);
if (visualPage) startRound();
