# Times tables: choosing the next problems

Status: **design proposal**, not yet implemented. It replaces the weighted lottery in `buildQueue()` ([nasobilka.js](nasobilka.js)). Facts are judged by the existing rules in [stats.js](stats.js), which this design does not change.

## 1. Goals

1. **Even coverage first.** Every fact in the selected tables is asked before any fact is asked a second time. Pure randomness can skip a fact for many rounds.
2. **Then concentrate on what is hard** for this particular child. A fact that is covered, correct and fast should fade into occasional review.
3. **Stay motivating.** A round must not turn into a wall of red facts. Easy items are mixed in on purpose.

## 2. Definitions (unchanged from the current app)

- A **fact** is an ordered pair (a, b), so 3·6 and 6·3 are two facts (100 in total). See §7 for the alternative.
- The **judgement** of a fact uses its last `WINDOW = 3` *cold* attempts. Re-asks after a mistake (`retry`) and the first-ever mistake on a fact (typo allowance) are excluded.
- **Status**: `none` (never asked), `bad`, `warn`, `good`. A fact is *provisional* with fewer than 2 cold attempts.

New derived quantities:

| Symbol | Meaning |
|---|---|
| **covered(f)** | at least 2 cold attempts, so it is not provisional |
| **d(f)** ∈ [0, 1] | difficulty score, see below |
| **age(f)** | time since the fact was last asked (∞ if never) |

**Difficulty score**

```
err(f)  = errors in window / window size                       (0 … 1)
slow(f) = clamp((median time − fastSec) / (slowSec − fastSec), 0, 1)
d(f)    = 1                          if status = none
        = 0.5·err(f) + 0.5·slow(f)   otherwise
```

This reuses the existing `fastSec` and `slowSec` thresholds, so the score always agrees with the colours the child sees on the map.

## 3. Pools

For the tables selected in settings, every fact belongs to exactly one pool:

| Pool | Condition |
|---|---|
| **U** (uncovered) | not covered |
| **H** (hard) | covered and status ≠ `good` (red or orange) |
| **K** (known) | covered and status = `good` |

## 4. Round composition

A round has `sessionLen` slots (default 20). The slots are split between pools by quota. The mode depends on how much is still uncovered:

| Mode | When | U | H | K |
|---|---|---|---|---|
| **Coverage** | uncovered facts ≥ 10 % of the facts in scope | 70 % | 20 % | 10 % |
| **Focus** | otherwise | 25 % | 60 % | 15 % |

Quotas are rounded and capped by pool size. Slots a pool cannot fill go to **H first**, then **U**, then **K**. So a child with nothing hard still gets a full round of review, and a brand-new child gets a full round of new facts.

## 5. Choosing inside a pool

- **U: least recently asked first.** Never-asked facts come first, with random tie-breaking. Within one cycle this is a deck without replacement: no fact is asked twice before every fact has been asked once. It needs no extra stored state, because `lastSeen` is already derived from the attempt log.
- **H: weighted sample by difficulty and staleness.** Without replacement (Efraimidis–Spirakis, as in the current code), with weight

  ```
  w(f) = 0.15 + d(f)² + 0.1 · min(age(f) in days, 7)
  ```

  Squaring concentrates effort on the worst facts. The constant 0.15 guarantees that no hard fact starves, and the age term stops the same few facts from monopolising every round.
- **K: oldest first**, as today. An optional upgrade is an expanding interval (1, 3, 7, 14 days after successive successes). A fact becomes *due* once its interval has passed, and any mistake resets it.

Finally the picked set is shuffled and passed through the existing `spread()`, which keeps a fact and its mirror from appearing back to back. The set is **interleaved**: pools are mixed within the round, not asked in blocks.

### Pseudocode

```
buildQueue():
  facts  ← all (a,b) with a or b in selected tables
  mode   ← uncovered(facts) ≥ 0.10·|facts| ? COVERAGE : FOCUS
  quota  ← QUOTAS[mode] · sessionLen        // per pool, rounded
  pick U ← oldest-first(U, quota.U)
  pick H ← weightedSample(H, quota.H, w)
  pick K ← oldest-first(K, quota.K)
  fill any shortfall: H, then U, then K
  return spread(shuffle(picks))
```

## 6. Worked example

A child has covered 70 of 100 facts. Of those, 12 are red or orange, 58 are green, and 30 are uncovered.

- 30 uncovered = 30 % ≥ 10 %, so the round is in **Coverage** mode. The quota is 14 U, 4 H and 2 K.
- The 14 uncovered facts are the ones never asked or asked longest ago. The 4 hard facts are drawn with weights, where the 12 facts sit between about 0.3 and 1.2. The 2 known facts are the two least recently seen green ones.
- After two such rounds, fewer than 10 facts remain uncovered. The mode switches to **Focus** (5 U, 12 H, 3 K), and the 12 hard facts are asked roughly twice a round on average.

## 7. Open decisions (defaults chosen)

1. **Mirror pairs.** Default: 3·6 and 6·3 stay separate facts, because children often learn the two orientations at different speeds. Treating them as one fact (55 facts) would roughly halve the coverage time. A hybrid is to ask a random orientation and credit both.
2. **Thresholds.** `10 %`, the quotas and the weight constants are starting values. Put them next to `KNOWN_SHARE` and tune them from real data.
3. **Hard = colour.** Hard facts are red or orange, so the score and the map never disagree.

## 8. Discussion with the literature

> The citations below are given from memory. Verify the exact volume, page and year before quoting them in anything formal.

**Spacing and retrieval practice.** Spacing practice over time produces better long-term retention than massing it (Cepeda, Pashler, Vul, Wixted & Rohrer, 2006, *Psychological Bulletin* 132). Retrieving an answer is itself a learning event, stronger than re-reading it (Roediger & Karpicke, 2006, *Psychological Science* 17). The algorithm respects both. Coverage-first with oldest-first ordering spaces repetitions naturally, and every question is a retrieval attempt, not a display. Expanding intervals for known facts follow the lineage of Pimsleur (1967), Leitner (1972) and SuperMemo-style schedulers. Modern variants such as half-life regression (Settles & Meeder, 2016) and Math Garden's on-the-fly item-difficulty estimation (Klinkenberg, Straatemeier & van der Maas, 2011, *Computers & Education* 57) show that adapting to the individual works at scale. Our difficulty score is a deliberately simple relative of those models.

**Desirable difficulties.** Bjork (1994) argues that conditions which feel harder, such as spacing and interleaving, improve long-term learning. Concentrating on hard facts (§5) is in line with this. The risk is that too much difficulty becomes demoralising, which is why H is capped at 60 % and K and U are always present.

**Interleaving.** Mixed practice beats blocked practice for retention and discrimination (Rohrer & Taylor, 2007, *Instructional Science* 35; Rohrer, Dedrick & Stershic, 2015, *J. Educational Psychology* 107). A shuffled round mixing all tables, as here, is interleaved. A *blocked* practice of "only the 7s" is better kept as the explicit table filter in settings, used when a child is first meeting a table.

**Why some facts are harder.** In multiplication, "large" facts (6–9) are slower and more error-prone than small ones, and ties such as 5·5 are easier (the problem-size effect; Campbell & Graham, 1985, *Canadian J. Psychology* 39). Children also confuse a fact with its neighbours in the table, which is interference, so errors are not random. The algorithm does not assume a difficulty model. It measures difficulty per child from their own errors and times, which avoids hard-coding these averages. A prior from problem size could, however, help to order the very first rounds.

**Automaticity and strategies.** Fluency matters because it frees working memory for harder tasks (the cognitive-load argument, Sweller, 1988). Baroody (2006, *Teaching Children Mathematics* 13) stresses that fluency should rest on understanding and strategies, not on bare memorisation alone, and Woodward (2006, *Learning Disability Quarterly* 29) reports gains from combining strategy instruction with timed practice. This is why the app has the picture of the array (the rectangle with the 5-split) next to the drill. The scheduler decides *what* to practise, not *how to understand it*, and should not be mistaken for a complete curriculum.

**Incremental rehearsal and mixing known with unknown.** Interleaving a few known items among unknown ones, so that most trials succeed, is the core of incremental rehearsal (Burns, 2005, *Education and Treatment of Children* 28). The K share and the 85 % rule are related. Wilson, Shenhav, Straccia & Cohen (2019, *Nature Communications* 10) show that learning is fastest when error rate is about 15 %. Our quotas should be checked against this in practice. If a child's round accuracy falls well below 80 %, the H share should shrink.

**Dropping learned items.** Kornell & Bjork (2008, *Memory* 16) found that learners who drop flashcards too early lose out compared with continued spaced review. For that reason green facts never leave the pool: they only become rare.

**Timing, anxiety and fairness.** Time pressure can increase maths anxiety, which impairs working memory (Ashcraft, 2002, *Current Directions in Psychological Science* 11), and critics of timed drills (e.g. Boaler, 2015) caution against making speed the goal. The app uses time only as a *threshold for green*, not as a countdown, and the first mistake on a fact is forgiven. These choices should stay. Selection should never be shown to the child as a ranking.

**Randomness itself.** Simple random sampling, which the current code approximates, has no long-term guarantees. Coverage gaps arise by chance, and the sampling theory behind weighted choice (Efraimidis & Spirakis, 2006, *Information Processing Letters* 97) says nothing about pedagogy. A deterministic backbone (oldest-first) with randomness only inside the H pool combines guaranteed coverage with enough unpredictability to prevent the child from learning the sequence instead of the facts.

## 9. Limitations

- The window of 3 attempts is short and noisy. A fact can flip between pools after one slow answer.
- Difficulty is per fact, not per concept, so it does not detect that a child struggles with "all the 7s". An extra weight for a table or digit-pair whose average d is high could capture this.
- No claim here has been validated on children using this app. The proposal should be assessed by measuring, per child, the number of rounds to full coverage, the number of rounds a fact stays red, and retention a week later, ideally with the old lottery as a comparison.
- A single child's data is small. Group-level evidence (above) supports the *direction* of the design, not the exact constants.

## 10. Implementation notes

- All changes fit inside `buildQueue()` and two small helpers, `difficulty(st)` and `oldestFirst(pool, n)`. The statistics module is untouched.
- No new persisted data is needed. `lastSeen` and the attempt log already exist.
- Constants (`COVERAGE_SWITCH`, `QUOTAS`, weight terms) should live in one config object so they can be tuned or exposed in settings.
