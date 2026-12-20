# HealthBeat.lk | Phase 4.6 reference interval review

**Draft for academic review • 21 December 2026 • No clinical approval**

These are examples from two US laboratory catalogues. They are separate from the application database. No Sri Lankan laboratory has been established as the source of the uploaded samples. Never use this table to classify an individual report. MedlinePlus explains why the issuing laboratory’s own interval matters [3].

## Source transcription

| Test | Source unit | Catalogue equivalent | Male | Female | Source |
|---|---|---|---|---|---|
| WBC | k/mm³ | 10^9/L | 3.7–10.5 | 3.7–10.5 | 1 |
| RBC | millions/mm³ | 10^12/L | 4.5–6.2 | 4.0–5.2 | 1 |
| HGB | g/dL | g/dL | 13.2–17.7 | 11.9–15.5 | 1 |
| PLT | k/mm³ | 10^9/L | 150–400 | 150–400 | 1 |
| FBS | mg/dL | mg/dL | Shared 70–99 | Shared 70–99 | 2 |

Source 1 gives adult blood count intervals for EDTA blood. RBC uses the 18+ row. Source 2 gives one glucose interval for serum or plasma. The two FBS fields repeat the same source interval for the software test. For this example, require documented fasting of at least eight hours. A report label alone cannot establish preparation. Do not treat a reference interval as a diagnostic decision threshold.

One mm³ equals one µL. Thousands per mm³ and millions per mm³ preserve the numerical values in the respective catalogue units above. A bare /µL lacks the thousands multiplier. Keep the saved value and unit intact. Synthetic report 9 must continue to show the PLT mismatch.

## Review before use

- Identify the issuing lab, test method, specimen, source document, version and dates of validity. Prefer the interval printed on the applicable report. Resolve discrepancies with the laboratory.
- Check the population and age on the collection date, applicable sex category, pregnancy context and any test preparation. Never guess a category from a name or silently reuse a different interval.
- Verify units, boundary inclusion and precision with the laboratory. The engineering tests assume inclusive endpoints. Never round a reading before the comparison.
- Record the qualified reviewer's decision for each test. Review the Sinhala, English and Tamil explanations separately. If evidence is missing or incompatible, keep the status unavailable.
- The current catalogue cannot establish all these conditions. Keep clinicalRangesEnabled false. This draft provides no SQL migration, runtime import or approval mechanism.

| Test | Local lab / document / version | Population / method confirmed | Reviewer and date | Decision |
|---|---|---|---|---|
| WBC | — | — | — | Pending |
| RBC | — | — | — | Pending |
| HGB | — | — | — | Pending |
| PLT | — | — | — | Pending |
| FBS | — | — | — | Pending |

## Sources

1. [University of Iowa Health Care, CBC, LAB294](https://www.healthcare.uiowa.edu/path_handbook/handbook/Test299.html)
2. [Labcorp, Glucose, 001032](https://www.labcorp.com/tests/001032/glucose?letter=F)
3. [MedlinePlus, How to Understand Your Lab Results](https://medlineplus.gov/lab-tests/how-to-understand-your-lab-results/)

## Engineering evidence

Phase 4.5 desktop screenshots show both synthetic test sets in English, Sinhala and Tamil. Both endpoints are included. The last two rows remain unclassified. The separate preview does not exercise the dashboard API. Phase 4.6 runs comparison checks on constructed inputs only. Passing tests cannot confirm medical suitability.
