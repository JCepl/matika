const visualTypes = {
  parts: 'Část, celek a zbytek',
  total: 'Součet a vztah',
  rate: 'Čas a vzdálenost',
  shared: 'Společná část',
  gaps: 'Body a mezery'
};

function visualButton(label, value, extraClass = '') {
  return `<button type="button" class="diagram-button ${extraClass}" data-value="${value}" aria-pressed="false">${label}</button>`;
}

function makeVisualQuestion(mode, index) {
  let item;

  if (mode === 'parts') {
    const part = randomInteger(3, 10);
    const total = 4 * part;
    const variant = index % 3;
    const names = ['Čtvrtina', 'Celek', 'Zbytek'];
    item = {
      statement: [
        `Stužka měří ${total} cm a rozdělíme ji na čtyři stejné díly.`,
        `Jedna čtvrtina stužky měří ${part} cm.`,
        `Stužka měří ${total} cm. Odstřihneme z ní jednu čtvrtinu.`
      ][variant],
      question: ['Kolik cm měří jedna čtvrtina?', 'Kolik cm měří celá stužka?', 'Kolik cm zbývá?'][variant],
      target: names[variant],
      expected: [part, total, total - part][variant],
      prompt: 'Označ v obrázku, co hledáš.',
      step: names[variant],
      picture: `<div class="parts">
        ${visualButton('Celý pruh', 'Celek', 'whole')}
        <div class="segments"><span></span><span></span><span></span><span></span></div>
        ${visualButton('Čtvrtina', 'Čtvrtina', 'quarter')}
        ${visualButton('Zbytek', 'Zbytek', 'remainder')}
      </div>`,
      explanation: `Celek měří ${total} cm, čtvrtina ${part} cm a zbytek ${total - part} cm.`
    };
  } else if (mode === 'total') {
    const b = randomInteger(4, 12);
    const multiple = index % 2 === 0;
    const a = multiple ? 2 * b : b + 6;
    const askA = index % 4 < 2;
    item = {
      statement: `A má ${multiple ? 'dvakrát tolik karet co' : 'o 6 karet víc než'} B. Dohromady mají ${a + b} karet.`,
      question: `Kolik karet má ${askA ? 'A' : 'B'}?`,
      target: `${multiple ? 'Násobek' : 'Rozdíl'} · ${askA ? 'A' : 'B'}`,
      expected: askA ? a : b,
      prompt: 'Co představuje přidaný díl v pruhu A?',
      step: multiple ? 'Další díl velikosti B' : '6 karet navíc',
      picture: `<div class="bar-row"><b>A</b><span>B</span><span class="extra">?</span></div>
        <div class="bar-row"><b>B</b><span>B</span></div>
        <p>Oba pruhy dohromady: ${a + b} karet</p>
        <div class="diagram-options">${visualButton('Další díl velikosti B', 'Další díl velikosti B')}
        ${visualButton('6 karet navíc', '6 karet navíc')}</div>`,
      explanation: multiple
        ? `Tři stejně velké díly dávají ${a + b} karet. B má ${b}, A má ${a}.`
        : `Po odečtení šesti karet zbývají dva stejné díly. B má ${b}, A má ${a}.`
    };
  } else if (mode === 'rate') {
    const duration = randomInteger(4, 9);
    const distance = randomInteger(3, 8);
    const count = randomInteger(2, 4);
    const askTime = index % 2 === 0;
    item = {
      statement: `Vlak jede stálým tempem. Za ${duration} min ujede ${distance} km.`,
      question: askTime ? `Za kolik minut ujede ${distance * count} km?` : `Kolik km ujede za ${duration * count} min?`,
      target: askTime ? 'Čas' : 'Vzdálenost',
      expected: (askTime ? duration : distance) * count,
      prompt: 'Vyber sloupec, kde je hledaná hodnota.',
      step: `${count}. interval`,
      picture: `<table class="rate"><thead><tr><th>Interval</th>${[1, 2, 3, 4].map(n =>
        `<th scope="col">${visualButton(n, `${n}. interval`)}</th>`).join('')}</tr></thead>
        <tbody><tr><th scope="row">Čas (min)</th>${[1, 2, 3, 4].map(n => `<td>${!askTime || n === 1 ? duration * n : '?'}</td>`).join('')}</tr>
        <tr><th scope="row">Cesta (km)</th>${[1, 2, 3, 4].map(n => `<td>${askTime || n === 1 ? distance * n : '?'}</td>`).join('')}</tr></tbody></table>`,
      explanation: `Za ${count} intervaly vlak ujede ${distance * count} km. Trvá mu to ${duration * count} min.`
    };
  } else if (mode === 'shared') {
    const smaller = randomInteger(6, 14);
    const difference = randomInteger(2, 7);
    const askLess = index % 2 === 0;
    item = {
      statement: `A a B mají dohromady ${smaller} karet. A a C mají dohromady ${smaller + difference} karet.`,
      question: askLess ? 'O kolik karet má B méně než C?' : 'O kolik karet má C víc než B?',
      target: askLess ? 'O kolik méně' : 'O kolik víc',
      expected: difference,
      prompt: 'Označ díl, který je společný oběma součtům.',
      step: 'A',
      picture: `<div class="bar-row"><b>${smaller}</b><span>A</span><span>B</span></div>
        <div class="bar-row"><b>${smaller + difference}</b><span>A</span><span>C</span><span class="extra">?</span></div>
        <div class="diagram-options">${['A', 'B', 'C'].map(letter => visualButton(letter, letter)).join('')}</div>`,
      explanation: `A je v obou součtech stejné. Rozdíl je ${smaller + difference} − ${smaller} = ${difference}.`
    };
  } else {
    const points = randomInteger(4, 6);
    const spacing = randomInteger(2, 7);
    const closed = index % 2 === 1;
    const gaps = closed ? points : points - 1;
    const point = '<span class="point" aria-label="Strom">●</span>';
    item = {
      statement: `${points} stromů stojí ${closed ? 'v uzavřeném okruhu' : 'v řadě'}. Mezi sousedními stromy je vzdálenost ${spacing} m.`,
      question: closed ? 'Kolik metrů měří celý okruh?' : 'Kolik metrů je od prvního stromu k poslednímu?',
      target: closed ? 'Uzavřený okruh' : 'Řada',
      expected: gaps * spacing,
      prompt: 'Označ všechny mezery, které patří do hledané cesty.',
      step: String(gaps),
      multi: true,
      picture: `<div class="point-path">${point}${Array.from({ length: points - 1 }, (_, i) =>
        visualButton(`${spacing} m`, i + 1, 'gap') + point
      ).join('')}</div>
      ${closed ? `<div class="return-path">${visualButton(`Zpět k prvnímu · ${spacing} m`, points, 'gap')}</div>` : ''}`,
      explanation: `${points} stromů tvoří ${gaps} mezer. Celková délka je ${gaps} × ${spacing} = ${gaps * spacing} m.`
    };
  }

  return {
    ...item, category: visualTypes[mode], pattern: item.target,
    operation: 'Grafický mezikrok a výpočet'
  };
}

function makeVisualRound(mode) {
  return Array.from({ length: 6 }, (_, index) => makeVisualQuestion(mode, index));
}
