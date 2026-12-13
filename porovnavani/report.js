const comparisonSources = new Map(CERMAT_COMPARISONS.map(source => [source.id, source]));

function comparisonReport(attempts, escape, title = 'O kolik a kolikrát') {
  if (!attempts.length) return `<p class="comparison-report">${escape(title)} · zatím bez výsledků</p>`;

  function breakdown(label, key) {
    const groups = new Map();
    for (const attempt of attempts) {
      const group = key(attempt);
      const totals = groups.get(group) || { total: 0, wrong: 0 };
      totals.total++;
      if (attempt.given !== attempt.expected || isDiagramMistake(attempt)) totals.wrong++;
      groups.set(group, totals);
    }
    const rows = [...groups].sort((a, b) => b[1].wrong - a[1].wrong);
    return `<details><summary>${label}</summary><ul>${rows.map(([group, totals]) =>
      `<li>${escape(group)} · ${totals.wrong} chyb z ${totals.total}</li>`
    ).join('')}</ul></details>`;
  }

  const isDiagramMistake = a => a.diagramExpected != null && a.diagramGiven !== a.diagramExpected;
  const diagramAttempts = attempts.filter(a => a.diagramExpected != null);
  const diagramMistakes = diagramAttempts.filter(isDiagramMistake);
  const diagramCategories = [...new Set(diagramAttempts.map(a => a.category))];
  const mistakes = attempts.filter(a => a.given !== a.expected || isDiagramMistake(a));
  const seen = new Set(attempts.map(attempt => attempt.source).filter(id => comparisonSources.has(id)));
  const recent = [...mistakes].sort((a, b) => b.t - a.t);
  return `<details class="comparison-report">
    <summary>${escape(title)} · ${mistakes.length} chyb z ${attempts.length}</summary>
    ${diagramAttempts.length ? `<details><summary>Chyby v obrázku (${diagramMistakes.length}) a ve výpočtu</summary>
      <ul>${diagramCategories.map(category => {
        const group = diagramAttempts.filter(a => a.category === category);
        return `<li>${escape(category)} · obrázek ${group.filter(isDiagramMistake).length}/${group.length}, výpočet ${group.filter(a => a.given !== a.expected).length}/${group.length}</li>`;
      }).join('')}</ul></details>` : ''}
    ${!diagramAttempts.length ? `<p>Procvičeno ${seen.size} z ${CERMAT_COMPARISONS.length} výskytů CERMATu.</p>` : ''}
    ${breakdown('Podle vztahu a hledané hodnoty', a => `${a.category || comparisonSources.get(a.source)?.category || 'Formulace'} · ${a.target}`)}
    ${breakdown('Podle formulace', a => a.pattern || comparisonSources.get(a.source)?.phrase || a.source)}
    ${breakdown('Podle potřebného postupu', a => a.operation)}
    ${recent.length ? `<details><summary>Chybné odpovědi (${recent.length})</summary><ol>${recent.map(a => {
      const source = comparisonSources.get(a.source);
      return `<li>${escape(a.statement)} ${escape(a.question)}<br>
        Odpověď ${escape(a.given)}, správně ${escape(a.expected)}.
        ${a.diagramExpected != null ? `<br>Obrázek: ${escape(a.diagramPrompt)} Odpověď ${escape(a.diagramGiven)}, správně ${escape(a.diagramExpected)}.` : ''}
        ${source ? `<a href="${escape(source.url)}#page=${source.page}">CERMAT ${source.year}, úloha ${escape(source.task)}</a>` : ''}
      </li>`;
    }).join('')}</ol></details>` : ''}
  </details>`;
}
