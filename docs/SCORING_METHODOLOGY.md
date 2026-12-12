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
| Very high | 95 |
| High | 85 |
| Moderate-high | 75 |
| Moderate | 65 |
| Moderate-low | 50 |
| Low | 35 |
| Very low | 20 |
| Unknown | no score |

Uncertainty is represented as a certainty confidence, so higher uncertainty cannot increase durability. The actual workbook mappings could not be verified because the workbook was not supplied.

## Driver fit

Detailed categories are rated 1–10, converted to a 0–100 scale for common normalization. Initial grouped weights are headroom 15%, legroom/knees 20%, seat support 20%, steering 15%, shoulders/hips 10%, visibility 5%, entry/exit 5%, and ride comfort 10%.

Any `Fail` result blocks active purchasing rankings unless an explicit override is recorded. Actual fit takes precedence over estimated research fit.

## Purchasing score

Initial weights are driver fit 55% and durability 45%. Watchlist items are displayed separately from active rankings. Platforms or vehicles with unknown/unmet mandatory requirements do not qualify. A result can be provisional when only an estimated fit or partial evidence is available.

All weight sets are editable and must total 100%.
