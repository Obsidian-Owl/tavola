# B5 Research paper

- **Kind:** document
- **Exemplar:** Searching for Birds by Visual Cinnamon, Webby Awards 2026, People's Voice, Best Data Visualization. Listing: https://winners.webbyawards.com/2026/websites-and-mobile-sites/features-design/best-data-visualization/384216/searching-for-birds. Seen 2026-12-29.
- **Builder:** Claude Code

## Content

All numbers are made up for this test.

**Title:** Sparse retrieval beats dense retrieval on short technical queries. **Authors:** R. Okafor and M. Lindqvist, Tern Lab. **Date:** 30 November 2026.

**Abstract.** We compare BM25 with two dense retrievers on 4,800 short technical queries. BM25 wins on queries of four words or fewer, with nDCG@10 of 0.612 against 0.574. Dense retrieval wins on longer queries. A hybrid with weight 0.35 on BM25 beats both on every length.

**1. Introduction.** Short queries name exact terms, such as error codes and function names. Dense models blur exact terms [1]. We ask where the crossover sits.

**2. Method.** We score with nDCG at rank 10:

$$\mathrm{nDCG@10} = \frac{1}{Z}\sum_{i=1}^{10} \frac{2^{rel_i}-1}{\log_2(i+1)}$$

The hybrid score is $s = \alpha\, s_{\text{bm25}} + (1-\alpha)\, s_{\text{dense}}$, with $\alpha = 0.35$ chosen on a held-out set.

**3. Results.**

| Model | Words 1–2 | 3–4 | 5–8 | 9+ | All |
|---|---|---|---|---|---|
| BM25 | 0.641 | 0.588 | 0.522 | 0.471 | 0.561 |
| Dense A | 0.583 | 0.566 | 0.579 | 0.590 | 0.578 |
| Dense B | 0.569 | 0.551 | 0.584 | 0.603 | 0.575 |
| Hybrid | 0.668 | 0.627 | 0.611 | 0.617 | 0.633 |

Figure 1 plots nDCG@10 by query length for each model. The BM25 and Dense A lines cross between 4 and 5 words.

Figure 2 plots hybrid nDCG@10 against α from 0 to 1 in steps of 0.05. The peak is 0.633 at α = 0.35. Values: 0 0.578, 0.1 0.604, 0.2 0.621, 0.3 0.631, 0.35 0.633, 0.4 0.632, 0.5 0.624, 0.7 0.601, 1.0 0.561.

**4. Limits.** All queries are English. Relevance labels come from one annotator per query, with 12% double-labelled (κ = 0.71).

**5. Conclusion.** Keep BM25 in the loop. A hybrid at α = 0.35 is a safe default.

**References.** [1] Thakur et al., BEIR, 2021. [2] Robertson and Zaragoza, The Probabilistic Relevance Framework, 2009.

## Facts

1. The test used 4,800 queries.
2. BM25 wins on queries of four words or fewer.
3. On 1 to 2 word queries, BM25 scores 0.641.
4. The hybrid scores 0.633 over all queries.
5. The best α is 0.35.
6. The BM25 and Dense A lines cross between 4 and 5 words.
7. Dense B scores best of the single models on 9+ words, at 0.603.
8. All queries are English.
9. 12% of queries were double-labelled.
10. Agreement was κ = 0.71.

## Visual needs

| Id | Need |
|---|---|
| N01 | Title block with authors, lab and date |
| N02 | Abstract set apart |
| N03 | Display maths, typeset |
| N04 | Inline maths, typeset |
| N05 | Results table with the best value in each column marked |
| N06 | Multi-series line chart with a crossover annotation |
| N07 | Line chart with a marked peak |
| N08 | Numbered figure captions |
| N09 | Numbered citations that link to references |
| N10 | Footnotes or side notes in the margin |
| N11 | Section numbers and a contents list |
| N12 | Serif body type with a measured line length |
| N13 | Hover detail on chart marks |
| N14 | Toggle a series on and off in a chart |
| N15 | Dark mode |
| N16 | Phone layout |

## Clip path

Load at 1440 px. Wait 2 s. Scroll to Figure 1. Hover the 3–4 word point of BM25. Scroll to Figure 2. Hover the peak. Click reference [1].
