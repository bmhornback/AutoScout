# Scoring methodology

Scores are qualitative research assessments, not statistically validated failure probabilities.

## Weighted averages and completeness

For answered items:

`score = Σ(score × weight) / Σ(answered weight)`

`completeness = Σ(answered weight) / Σ(all configured weight)`

Missing values are excluded, never treated as zero. The UI labels preliminary and incomplete scores.

## Durability

Initial weights are engine confidence 45%, transmission confidence 40%, and mechanical certainty 15%. Default qualitative mappings are:

| Level | Score |
| --- | ---: |
| Very high | 10 |
| High | 9 |
| Moderate-high | 7.5 |
| Moderate | 6.5 |
| Moderate-low | 5 |
| Low | 4 |
| Very low | 2 |
| Unknown | no score |

Uncertainty is converted to mechanical certainty:

| Uncertainty | Certainty /10 |
| --- | ---: |
| Low | 10 |
| Low-moderate | 8.5 |
| Moderate | 7.5 |
| Moderate-high | 6 |
| High | 4 |
| Unknown | no score |

Uncertainty is represented as mechanical certainty: low uncertainty becomes high certainty, and high uncertainty becomes low certainty. The mapping is configurable in code and must be editable in Settings in a future revision. The original workbook was not supplied in this workspace, so its exact numeric mapping should be confirmed by importing that workbook.

## Driver fit

Detailed categories are rated 1–10, converted to a 0–100 scale for common normalization. Initial grouped weights are headroom 15%, legroom/knees 20%, seat support 20%, steering 15%, shoulders/hips 10%, visibility 5%, entry/exit 5%, and ride comfort 10%.

Platform research can score the same eight grouped categories before a specific VIN is found. Unknown categories are excluded from the platform estimate and the UI reports completeness. Platform comfort evidence is used before the single legacy estimated-fit value. Actual VIN fit still takes precedence over all platform estimates.

Any `Fail` result blocks active purchasing rankings unless an explicit override is recorded. Actual fit takes precedence over estimated research fit.

## Purchasing score

Initial weights are driver fit 55% and durability 45%. Watchlist items are displayed separately from active rankings. Platforms or vehicles with unknown/unmet mandatory requirements do not qualify. A result can be provisional when only an estimated fit or partial evidence is available.

The shortlist defaults to descending overall purchasing score. Unscored vehicles sort after scored vehicles and ties are resolved by manufacturer and model. The same reusable score calculation is applied automatically to newly added or imported platforms once their driver-fit and durability inputs are entered; missing evidence remains unknown rather than receiving a fabricated score.

All weight sets are editable and must total 100%.
