// Story copy (all facts from the brief).
export const C = {
  kicker: 'Data story',
  date: '2 December 2026',
  dateISO: '2026-12-02',
  title: 'The city that stopped sleeping',
  sub: 'Hot nights in Port Ferris, 1976 to 2026',
  standfirst: 'The inner suburbs have twice the hot nights of the coast.',
  stripesCap: 'Each stripe is one year, 1976 to 2026, coloured by hot nights. Before 2016, each year takes its decade’s mean.',
  opening: ['A hot night is one where the air stays above 24 °C.', 'Port Ferris had 3 a year in the 1970s.', 'It had 29 in 2026.'],
  steps: [
    { h: 'Where it starts', p: 'From 1976 to 1985, Port Ferris had a mean of <b>3.1</b> hot nights a year.' },
    { h: 'Decade by decade', p: 'The mean rose every decade: <b>4.8</b> from 1986 to 1995, <b>7.9</b> to 2005, <b>13.6</b> to 2015 and <b>21.4</b> from 2016 to 2025.' },
    { h: '2026', p: 'Then came 2026, with <b>29</b> hot nights.' },
    { h: 'Year by year', p: 'From 2016 to 2026 the count moves up and down. It dipped to <b>16</b> in 2018 and reached <b>28</b> in 2025.' },
    { h: 'The trend', p: 'Through the ups and downs, the trend line climbs. The last year, 2026, is the highest: <b>29</b>.' },
  ],
  hottest: {
    h: 'Where it is hottest',
    p: ['The inner suburbs have twice the hot nights of the coast.', 'In 2026, Harbour Flats had the most hot nights, 41. Cape Ross, on the coast, had the fewest, 12.'],
    cap: 'Hot nights in 2026, by suburb.',
  },
  trees: {
    h: 'Tree cover against hot nights',
    p: ['The suburbs with the least tree cover have the most hot nights.', 'Harbour Flats has 8% tree cover and 41 hot nights. Cape Ross has 38% and 12.'],
    cap: 'Tree cover (%) against hot nights, 2026, by suburb.',
  },
  hurts: {
    h: 'Who it hurts',
    p: ['Hospital visits for heat rise by 11% for each hot night in a row.', 'On the fourth night in a row, visits are 46% above normal.'],
    cap: 'Hospital visits for heat, percent above normal, by hot nights in a row.',
    quote: 'On the fourth night in a row, visits are 46% above normal.',
  },
  helps: {
    h: 'What helps',
    p: ['Each 10 points of tree cover is linked with 7 fewer hot nights. The city plans 60,000 trees by 2032. Cool roofs in Harbour Flats cut indoor heat by 2.1 °C in a trial.'],
    stats: [
      { n: '7', u: 'fewer hot nights', d: 'linked with each 10 points of tree cover' },
      { n: '60,000', u: 'trees', d: 'planned by the city by 2032' },
      { n: '2.1 °C', u: 'less indoor heat', d: 'from cool roofs in a Harbour Flats trial' },
    ],
  },
  months: {
    h: 'Month by month',
    p: ['Hot nights by month in 2026, for December, January, February and March. Each chart has the same scale.'],
    cap: 'Hot nights by month, 2026. Same scale in each chart.',
  },
  method: [
    'All numbers are made up for this test. Port Ferris is a fictional city, and the map is drawn for illustration.',
    'A hot night is one where the air stays above 24 °C. Decade figures are the mean number of hot nights a year; 2026 is a single year.',
    'The trend line is a least-squares fit to the hot nights of each year from 2016 to 2026. Hospital visits are given as percent above normal, by the number of hot nights in a row.',
  ],
};
