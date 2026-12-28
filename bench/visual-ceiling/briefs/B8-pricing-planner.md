# B8 Pricing planner

- **Kind:** app control
- **Exemplar:** Where does the US get its goods? Take our quiz, by Reuters. Webby Awards 2026 nominee, Best Data Visualization. Listing: https://winners.webbyawards.com/2026/websites-and-mobile-sites/features-design/best-data-visualization/362471/where-does-the-us-get-its-goods-take-our-quiz. Seen 2026-12-29.
- **Builder:** Codex

## Content

**Title:** Cloudnest plan planner. **Audience:** buyers choosing a plan.

**Plans.**

| Plan | Base per month | Seats included | Extra seat | Storage | Support |
|---|---|---|---|---|---|
| Starter | AUD 0 | 3 | not allowed | 10 GB | Community |
| Team | AUD 49 | 10 | AUD 6 | 1 TB | Email |
| Business | AUD 199 | 50 | AUD 5 | 10 TB | Phone, 4 h |

**Inputs.** Seats: 1 to 200, default 12. Storage need: 10 GB to 20 TB, default 500 GB. Billing: monthly, or yearly at 2 months free. Add-on: audit log, AUD 2 a seat a month, Business only.

**Rules.** The planner shows the cheapest plan that meets every input. Starter fails above 3 seats. Team fails above 1 TB. With 12 seats, 500 GB and monthly billing, the answer is Team at AUD 61 a month. With 60 seats, the answer is Business at AUD 249 a month. Yearly billing shows ten times the monthly price.

**Scenario compare.** The buyer can save up to three scenarios and see them side by side.

## Facts

1. Starter is free and includes 3 seats.
2. Team costs AUD 49 a month for 10 seats.
3. An extra Team seat costs AUD 6.
4. Business includes 50 seats.
5. Team storage is 1 TB.
6. Business support answers by phone within 4 hours.
7. Yearly billing gives 2 months free.
8. The audit log costs AUD 2 a seat a month.
9. 12 seats with 500 GB monthly gives Team at AUD 61.
10. 60 seats gives Business at AUD 249.

## Visual needs

| Id | Need |
|---|---|
| N01 | Plan cards with the recommended plan marked |
| N02 | Seat slider with a live value |
| N03 | Storage input with units |
| N04 | Billing toggle |
| N05 | Live total that updates as inputs change |
| N06 | Breakdown of the total |
| N07 | Reason text when a plan fails a need |
| N08 | Save up to three scenarios |
| N09 | Side-by-side scenario compare |
| N10 | Comparison table of plan features |
| N11 | Motion on total change |
| N12 | Dark mode |
| N13 | Phone layout |

## Clip path

Load at 1440 px. Wait 2 s. Drag seats from 12 to 60. Switch to yearly. Save the scenario. Drag seats to 8. Save. Open the compare view.
