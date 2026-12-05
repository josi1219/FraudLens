# FraudLens interview notes

Use these as speaking notes, not a script. Keep the distinction between an
offline portfolio evaluation and a production fraud system clear.

## 60-second pitch

FraudLens is an end-to-end fraud-triage demo built around a practical review
question: if reviewing one transaction costs a fixed amount, which transactions
should an analyst inspect first? The API scores transactions with a
LightGBM model and sigmoid calibration, then flags a transaction when its
expected fraud loss is at least the review cost. The UI shows the ranked queue,
per-row feature contributions, estimated costs, and labelled outcomes when
available.

I used the public Worldline/ULB credit-card dataset: two days of 2013 data,
with 473 frauds after deduplication. The model's reported test average
precision is 0.793, with a bootstrap interval of 0.694 to 0.881. The result is
interesting but not a production claim: I chose the chronological split
boundaries using fraud counts in both validation and test, so the test window
is not fully independent. FraudLens is deployed as one Docker service on
Render, but it is a portfolio demonstration and must not be used on real
payment-card data.

## Three-minute walkthrough

1. **Start with the user problem.** A small risk-operations team cannot
   manually inspect every transaction. Reviewing has a cost, and missed fraud
   has a different cost.
2. **Show the demo.** Load the bundled labelled batch. Explain that this is a
   fixed, time-ordered 10,000-row sample from the test window, not a live feed.
3. **Explain the policy.** The review-cost control changes the rule
   `probability × amount >= review_cost`. The API recalculates the queue and
   expected costs. Realised costs are shown only because the demo includes
   labels.
4. **Inspect an item.** The queue is ranked by expected loss. The row drawer
   shows up to five LightGBM feature contributions. They are log-odds
   contributions from anonymised PCA components, not human-readable causal
   explanations or percentage-point changes.
5. **Show the model card.** Average precision is primary because fraud is rare;
   ROC-AUC is reference only. The card also shows the bootstrap interval,
   calibration, baseline comparison, policy outcomes, split counts, and
   limitations.
6. **Close on engineering and limitations.** A single Docker service hosts
   FastAPI and the built frontend. The backend keeps batches in process memory,
   so state disappears on restart or idle shutdown. This is a working portfolio
   demo, not a secure or scalable financial service.

## Technical decisions

- **Average precision:** it better highlights retrieval quality when positive
  cases are rare. ROC-AUC is still reported as a secondary reference.
- **Chronological splitting:** transaction order matters, so random splitting
  would make evaluation less representative of future use. The current
  implementation sought at least 60 frauds in validation and test by selecting
  a train fraction based on both windows' fraud counts. That selection means
  test labels influenced the boundary; disclose this and do not call the test
  fully independent.
- **Calibration:** the expected-loss rule depends on probabilities being
  meaningful enough to combine with transaction amount. A sigmoid calibrator
  is fitted on validation; Brier score fell from 0.000477 to 0.000451 on the
  reported test window.
- **Cost-aware decision rule:** flag when `p × amount >= review_cost`. This
  makes the review assumption explicit, but the current one-cost model omits
  customer friction and other operational costs.
- **TreeSHAP through LightGBM:** `pred_contrib` gives local contributions
  without adding the separate `shap` package to the runtime. Because V1–V28
  are anonymised, these contributions are technically inspectable but not
  meaningful business concepts.
- **One Docker service:** the built frontend and API are same-origin, which
  keeps deployment straightforward. One worker is required while batch state
  is in memory.
- **Bounded explanation work:** uploads calculate probabilities without
  explaining every row. The UI asks for explanations for shown or exported
  rows. A full 20,000-row explanation benchmark still took 83.1 seconds on
  one CPU, missing the original 10-second target.

## Likely questions

### Why not optimize ROC-AUC?

Fraud is highly imbalanced. Average precision focuses on the precision/recall
trade-off for the rare positive class and better reflects whether useful fraud
cases appear near the top of a review queue. ROC-AUC is included for context,
not as the primary selection metric.

### Why is the test score not a clean, independent estimate?

I selected the split boundary by looking for at least 60 frauds in both
validation and test. That used test labels in a design decision. The model was
not fitted on test rows, but the final test window was still influenced by its
labels. The bootstrap interval does not correct this. I would report the
current number with that caveat and use new, representative future data for a
stronger independent evaluation.

### Why use a calibrated probability?

The policy multiplies probability by amount to estimate loss. Calibration
matters for that interpretation. The sigmoid calibrator is fitted on
validation data, and the reported Brier score improved from 0.000477 to
0.000451 on test. This is a small dataset, so it is evidence for this
experiment only.

### Did you choose LightGBM after comparing every model?

No. LightGBM was the predetermined primary model family. The class-weighted
logistic-regression baseline was also measured: test average precision was
0.721 versus 0.793 for LightGBM. I did not perform broad hyperparameter search,
but I did run a focused expanding-window comparison of LightGBM class weights
using training data only. Mean fold AP was 0.783 unweighted, 0.786 with
square-root weighting, and 0.335 with full-ratio weighting. The square-root
difference was small relative to fold variation, so the committed model stays
unweighted; these are development-selection results, not an independent test
estimate.

### What do the reasons mean?

They are signed contributions to the LightGBM score on the log-odds scale.
They show which model features pushed a particular score up or down. V1–V28
are anonymised PCA components, so the reasons cannot be translated into
concrete explanations like a merchant category or device type.

### Does the reported savings mean the system saved that money?

No. The $3,762.91 figure is a realised cost calculation on the selected test
window at a hypothetical $5 review cost, compared with flagging nothing. It
assumes a fixed manual-review cost and does not model customer friction,
operational constraints, or future data. It is not a real business result.

### Why is scoring 20,000 explained rows slow?

Tree contribution calculation is more expensive than probability scoring.
The benchmark took 83.1 seconds for 20,000 rows with explanations on one CPU.
Normal API uploads score the batch without explanations and calculate
contributions on queue or export rows as needed. The original bulk explanation
target remains unmet.

### What would you do next as the ML engineer?

I would obtain a later, representative time period and lock it as an untouched
out-of-time test before comparing model changes. I would use rolling or
walk-forward validation inside the development period, compare imbalance
strategies using average precision and calibration, and only then revisit
thresholds and cost assumptions. I would monitor calibration and performance
drift before proposing retraining. A new model would need a versioned artifact
and a complete evaluation.

## Claims to avoid

- Do not describe the reported test score as unbiased or fully independent.
- Do not call the model production-ready or suitable for real payment-card
  decisions.
- Do not describe PCA component contributions as causal or human-readable
  fraud reasons.
- Do not call modelled savings actual savings.
- Do not claim the 20,000-row explanation performance target passed.
