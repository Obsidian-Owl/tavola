// All content comes from brief B1. No added facts.
export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep"];
export const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September"];
export const REVENUE = [101.2, 104.8, 109.9, 112.4, 116.3, 121.0, 129.5, 137.8, 145.3];
export const FUEL = [182, 185, 189, 196, 204, 211, 219, 226, 231];
export const SURCHARGE = [100, 100, 101, 102, 104, 106, 108, 110, 112];
export const REGIONS = [
  { key: "nsw", name: "New South Wales", value: 148.2 },
  { key: "vic", name: "Victoria", value: 121.7 },
  { key: "qld", name: "Queensland", value: 84.9 },
  { key: "wa", name: "Western Australia", value: 39.4 },
  { key: "sa", name: "South Australia", value: 18.4 },
];
export const COSTS = [
  { key: "wages", name: "Wages", value: 38, color: "var(--teal)" },
  { key: "fuel", name: "Fuel", value: 31, color: "var(--flare)" },
  { key: "lease", name: "Fleet lease", value: 17, color: "var(--lease)" },
  { key: "depots", name: "Depots", value: 9, color: "var(--sand)" },
  { key: "other", name: "Other", value: 5, color: "var(--stone)" },
];
export const KPIS = [
  { key: "rev", label: "Revenue", value: 412.6, dec: 1, unit: "AUD m", dir: "up", change: "+18.0%", was: "AUD 349.7 m in Q2", series: REVENUE, cap: ["Jan", "Sep"] },
  { key: "ebit", label: "EBIT margin", value: 9.8, dec: 1, unit: "%", dir: "down", change: "−1.6 pts", was: "11.4% in Q2", series: [11.4, 9.8], cap: ["Q2", "Q3"] },
  { key: "otd", label: "On-time delivery", value: 95.4, dec: 1, unit: "%", dir: "up", change: "+2.3 pts", was: "93.1% in Q2", series: [93.1, 95.4], cap: ["Q2", "Q3"] },
  { key: "cust", label: "Active customers", value: 3115, dec: 0, unit: "", dir: "up", change: "+9.7%", was: "2,840 in Q2", series: [2840, 3115], cap: ["Q2", "Q3"] },
];
export const TABLE = [
  { m: "Revenue (AUD m)", q2: "349.7", q3: "412.6", ch: "+18.0%", dir: "up" },
  { m: "EBIT margin", q2: "11.4%", q3: "9.8%", ch: "−1.6 pts", dir: "down" },
  { m: "On-time delivery", q2: "93.1%", q3: "95.4%", ch: "+2.3 pts", dir: "up" },
  { m: "Active customers", q2: "2,840", q3: "3,115", ch: "+9.7%", dir: "up" },
];
export const WELL = [
  "The Brisbane depot opened two weeks early.",
  "The Melbourne night run cut late deliveries by a third.",
  "Three new retail contracts started in August.",
];
export const RISKS = [
  "Fuel could reach 250 cents by December.",
  "The Perth lease ends in March, and renewal may cost 22% more.",
  "Driver turnover rose to 19% a year.",
];
export const SECTIONS = [
  ["overview", "Overview"], ["revenue", "Revenue"], ["regions", "Regions"], ["fuel", "Fuel"],
  ["numbers", "Numbers"], ["quarter", "Quarter"], ["asks", "Asks"],
];
