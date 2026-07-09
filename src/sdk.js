// falladviser-v2-sdk · UK financial adviser calculation engine
// Extracted verbatim from falladviser-v2 · MIT · public-safe.
// TAX YEAR: 2025-26 · England/Wales/NI + Scotland bands · IHT with post-2026 BPR/APR reform cap.
// NOT financial advice. Verify against HMRC before acting.

export const VERSION = '1.0.0';
export const TAX_YEAR = '2025-26';

export const RULES = {
  taxYear: TAX_YEAR,
  personalAllowance: 12570, paTaperStart: 100000, paTaperEnd: 125140,
  basicRateBand: 37700, basicRate: 0.20,
  higherRateStart: 50270, higherRate: 0.40,
  additionalRateStart: 125140, additionalRate: 0.45,
  scotland: {
    starterRate: 0.19, starterTop: 14876,
    basicRate: 0.20, basicTop: 26561,
    intermediateRate: 0.21, intermediateTop: 43662,
    higherRate: 0.42, higherTop: 75000,
    advancedRate: 0.45, advancedTop: 125140,
    topRate: 0.48
  },
  niPrimaryThreshold: 12570, niUpperEarningsLimit: 50270, niMainRate: 0.08, niUpperRate: 0.02,
  dividendAllowance: 500, dividendBasicRate: 0.0875, dividendHigherRate: 0.3375, dividendAdditionalRate: 0.3935,
  cgtAllowance: 3000, cgtBasicRate: 0.18, cgtHigherRate: 0.24,
  savingsAllowanceBasic: 1000, savingsAllowanceHigher: 500, savingsAllowanceAdditional: 0,
  savingsStartingRateBand: 5000,
  isaAllowance: 20000, lisaAllowance: 4000, lisaBonusPct: 0.25, juniorIsaAllowance: 9000,
  pensionAnnualAllowance: 60000,
  pensionAATaperStart: 260000,
  pensionThresholdIncome: 200000,
  pensionAATaperFloor: 10000,
  pensionAATaperRate: 0.5,
  pensionCarryForwardYears: 3,
  mpaa: 10000,
  lumpSumAllowance: 268275,
  lumpSumDeathBenefit: 1073100,
  statePensionWeekly: 230.25, statePensionAnnual: 11973, statePensionQualifyingYears: 35, statePensionMinYears: 10, class3NIcost: 907,
  ihtNilRateBand: 325000, ihtResidenceNilRateBand: 175000, ihtRate: 0.40, ihtReducedRate: 0.36,
  bprAprCap: 1000000, bprAprAboveCapRate: 0.50,
  marriageAllowance: 1260,
  hicbcStart: 60000, hicbcEnd: 80000, hicbcRatePer200: 0.01,
  childBenefitFirst: 26.05, childBenefitOther: 17.25,
  autoEnrolMinEmployer: 0.03, autoEnrolMinEmployee: 0.05,
  atrAllocations: {
    1: { eq: 0.10, bond: 0.30, cash: 0.55, alt: 0.05, label: 'Defensive' },
    2: { eq: 0.25, bond: 0.40, cash: 0.30, alt: 0.05, label: 'Cautious' },
    3: { eq: 0.40, bond: 0.40, cash: 0.15, alt: 0.05, label: 'Cautious-balanced' },
    4: { eq: 0.55, bond: 0.30, cash: 0.10, alt: 0.05, label: 'Balanced' },
    5: { eq: 0.70, bond: 0.20, cash: 0.05, alt: 0.05, label: 'Balanced-growth' },
    6: { eq: 0.80, bond: 0.13, cash: 0.02, alt: 0.05, label: 'Growth' },
    7: { eq: 0.90, bond: 0.05, cash: 0.00, alt: 0.05, label: 'Adventurous' }
  }
};

export const ASSET_CLASSES = {
  cash:   { label: 'Cash', risk: 0, bucket: 'cash' },
  bond:   { label: 'Bonds / Gilts', risk: 1, bucket: 'bond' },
  equity: { label: 'Equity / Shares', risk: 3, bucket: 'eq' },
  fund:   { label: 'Fund / ETF', risk: 2, bucket: 'eq' },
  reit:   { label: 'REIT / Property', risk: 2, bucket: 'eq' },
  commodity: { label: 'Commodity / Gold', risk: 2, bucket: 'alt' },
  crypto: { label: 'Crypto', risk: 5, bucket: 'alt' },
  pension:{ label: 'Pension (untyped)', risk: 2, bucket: 'eq' },
  alt:    { label: 'Alternatives', risk: 3, bucket: 'alt' },
  other:  { label: 'Other', risk: 2, bucket: 'alt' }
};

export const TAX_WRAPPERS = {
  isa_ss:   { label: 'S&S ISA', isa: true },
  isa_cash: { label: 'Cash ISA', isa: true },
  isa_lisa: { label: 'LISA', isa: true, lisa: true },
  isa_if:   { label: 'IFISA', isa: true },
  sipp:     { label: 'SIPP', pension: true },
  workplace:{ label: 'Workplace pension', pension: true },
  gia:      { label: 'GIA (taxable)', taxable: true },
  premium:  { label: 'Premium Bonds', taxable: false },
  bank:     { label: 'Bank account', taxable: false },
  trust:    { label: 'Trust', taxable: true },
  bond:     { label: 'Investment bond', taxable: true },
  other:    { label: 'Other' }
};

// ─── Personal Allowance taper ──────────────────────────────────────
export function adjustedPersonalAllowance(income) {
  const over = Math.max(0, income - RULES.paTaperStart);
  return Math.max(0, RULES.personalAllowance - Math.floor(over / 2));
}

// ─── Income tax (England/Wales/NI) ─────────────────────────────────
export function incomeTaxEngland(income, paAdj) {
  const pa = paAdj == null ? adjustedPersonalAllowance(income) : paAdj;
  let remaining = Math.max(0, income - pa);
  const bands = []; let tax = 0;
  const basic = Math.min(remaining, RULES.basicRateBand);
  if (basic > 0) { tax += basic * RULES.basicRate; bands.push({ label: 'Basic 20%', rate: RULES.basicRate, amount: basic, tax: basic * RULES.basicRate }); remaining -= basic; }
  const higherBandSize = RULES.additionalRateStart - RULES.higherRateStart;
  const higher = Math.min(remaining, higherBandSize);
  if (higher > 0) { tax += higher * RULES.higherRate; bands.push({ label: 'Higher 40%', rate: RULES.higherRate, amount: higher, tax: higher * RULES.higherRate }); remaining -= higher; }
  if (remaining > 0) { tax += remaining * RULES.additionalRate; bands.push({ label: 'Additional 45%', rate: RULES.additionalRate, amount: remaining, tax: remaining * RULES.additionalRate }); }
  let marginalRate = 0;
  if (income <= pa) marginalRate = 0;
  else if (income <= RULES.higherRateStart) marginalRate = RULES.basicRate;
  else if (income <= RULES.additionalRateStart) marginalRate = RULES.higherRate;
  else marginalRate = RULES.additionalRate;
  if (income > RULES.paTaperStart && income <= RULES.paTaperEnd) marginalRate = 0.60;
  return { tax, bands, paUsed: pa, marginalRate };
}

// ─── Income tax (Scotland) ─────────────────────────────────────────
export function incomeTaxScotland(income, paAdj) {
  const pa = paAdj == null ? adjustedPersonalAllowance(income) : paAdj;
  const S = RULES.scotland;
  let remaining = Math.max(0, income - pa);
  const bands = []; let tax = 0;
  const starter = Math.min(remaining, S.starterTop - RULES.personalAllowance);
  if (starter > 0) { tax += starter * S.starterRate; bands.push({ label: 'Starter 19%', rate: S.starterRate, amount: starter, tax: starter * S.starterRate }); remaining -= starter; }
  const basic = Math.min(remaining, S.basicTop - S.starterTop);
  if (basic > 0) { tax += basic * S.basicRate; bands.push({ label: 'Basic 20%', rate: S.basicRate, amount: basic, tax: basic * S.basicRate }); remaining -= basic; }
  const inter = Math.min(remaining, S.intermediateTop - S.basicTop);
  if (inter > 0) { tax += inter * S.intermediateRate; bands.push({ label: 'Intermediate 21%', rate: S.intermediateRate, amount: inter, tax: inter * S.intermediateRate }); remaining -= inter; }
  const higher = Math.min(remaining, S.higherTop - S.intermediateTop);
  if (higher > 0) { tax += higher * S.higherRate; bands.push({ label: 'Higher 42%', rate: S.higherRate, amount: higher, tax: higher * S.higherRate }); remaining -= higher; }
  const adv = Math.min(remaining, S.advancedTop - S.higherTop);
  if (adv > 0) { tax += adv * S.advancedRate; bands.push({ label: 'Advanced 45%', rate: S.advancedRate, amount: adv, tax: adv * S.advancedRate }); remaining -= adv; }
  if (remaining > 0) { tax += remaining * S.topRate; bands.push({ label: 'Top 48%', rate: S.topRate, amount: remaining, tax: remaining * S.topRate }); }
  let marginalRate = 0;
  if (income <= pa) marginalRate = 0;
  else if (income <= S.starterTop) marginalRate = S.starterRate;
  else if (income <= S.basicTop) marginalRate = S.basicRate;
  else if (income <= S.intermediateTop) marginalRate = S.intermediateRate;
  else if (income <= S.higherTop) marginalRate = S.higherRate;
  else if (income <= S.advancedTop) marginalRate = S.advancedRate;
  else marginalRate = S.topRate;
  if (income > RULES.paTaperStart && income <= RULES.paTaperEnd) marginalRate = Math.max(marginalRate, 0.63);
  return { tax, bands, paUsed: pa, marginalRate };
}

export function incomeTax(income, region = 'England', paAdj) {
  return region === 'Scotland' ? incomeTaxScotland(income, paAdj) : incomeTaxEngland(income, paAdj);
}

// ─── National Insurance (Class 1 employee) ─────────────────────────
export function nationalInsurance(income) {
  const main = Math.max(0, Math.min(income, RULES.niUpperEarningsLimit) - RULES.niPrimaryThreshold);
  const upper = Math.max(0, income - RULES.niUpperEarningsLimit);
  const ni = main * RULES.niMainRate + upper * RULES.niUpperRate;
  return { ni, mainAmount: main, upperAmount: upper };
}

// ─── Dividend tax ──────────────────────────────────────────────────
export function dividendTax(dividend, salaryIncome = 0) {
  if (!dividend) return { tax: 0, bands: [] };
  let taxable = Math.max(0, dividend - RULES.dividendAllowance);
  const pa = adjustedPersonalAllowance(salaryIncome + dividend);
  const taxableSalary = Math.max(0, salaryIncome - pa);
  const basicBandUsed = Math.min(taxableSalary, RULES.basicRateBand);
  const basicBandLeft = Math.max(0, RULES.basicRateBand - basicBandUsed);
  let tax = 0; const bands = [];
  const inBasic = Math.min(taxable, basicBandLeft);
  if (inBasic > 0) { tax += inBasic * RULES.dividendBasicRate; bands.push({ label: 'Div basic 8.75%', amount: inBasic, tax: inBasic * RULES.dividendBasicRate }); taxable -= inBasic; }
  const higherBandSize = RULES.additionalRateStart - RULES.higherRateStart;
  const inHigher = Math.min(taxable, higherBandSize);
  if (inHigher > 0) { tax += inHigher * RULES.dividendHigherRate; bands.push({ label: 'Div higher 33.75%', amount: inHigher, tax: inHigher * RULES.dividendHigherRate }); taxable -= inHigher; }
  if (taxable > 0) { tax += taxable * RULES.dividendAdditionalRate; bands.push({ label: 'Div additional 39.35%', amount: taxable, tax: taxable * RULES.dividendAdditionalRate }); }
  return { tax, bands };
}

// ─── Capital Gains Tax ─────────────────────────────────────────────
export function capitalGainsTax(realisedGain, salaryIncome = 0) {
  if (realisedGain <= 0) return { tax: 0, bands: [] };
  const taxable = Math.max(0, realisedGain - RULES.cgtAllowance);
  if (taxable <= 0) return { tax: 0, bands: [{ label: 'Within £' + RULES.cgtAllowance + ' allowance', amount: realisedGain, tax: 0 }] };
  const pa = adjustedPersonalAllowance(salaryIncome);
  const taxableSalary = Math.max(0, salaryIncome - pa);
  const basicLeft = Math.max(0, RULES.basicRateBand - Math.min(taxableSalary, RULES.basicRateBand));
  let tax = 0; const bands = [];
  const inBasic = Math.min(taxable, basicLeft);
  if (inBasic > 0) { tax += inBasic * RULES.cgtBasicRate; bands.push({ label: 'CGT basic 18%', amount: inBasic, tax: inBasic * RULES.cgtBasicRate }); }
  const inHigher = taxable - inBasic;
  if (inHigher > 0) { tax += inHigher * RULES.cgtHigherRate; bands.push({ label: 'CGT higher 24%', amount: inHigher, tax: inHigher * RULES.cgtHigherRate }); }
  return { tax, bands };
}

// ─── High Income Child Benefit Charge (2024+ taper £60k-£80k) ──────
export function hicbcCharge({ adjustedNetIncome = 0, childBenefitClaimed = 0 } = {}) {
  const ani = adjustedNetIncome;
  if (ani <= RULES.hicbcStart) return { charge: 0, childBenefit: childBenefitClaimed, adjustedNetIncome: ani, chargePct: 0 };
  if (ani >= RULES.hicbcEnd) return { charge: childBenefitClaimed, childBenefit: childBenefitClaimed, adjustedNetIncome: ani, chargePct: 1 };
  const over = ani - RULES.hicbcStart;
  const chargePct = Math.min(1, Math.floor(over / 200) * RULES.hicbcRatePer200);
  return { charge: childBenefitClaimed * chargePct, childBenefit: childBenefitClaimed, adjustedNetIncome: ani, chargePct };
}

// ─── Marriage Allowance impact ─────────────────────────────────────
export function marriageAllowanceImpact({ direction = 'none', income = 0, claimed = false } = {}) {
  if (!claimed) return { eligible: false, impact: 0, direction };
  if (direction === 'receiving') {
    return { eligible: true, impact: RULES.marriageAllowance * RULES.basicRate, direction, adjustedPA: adjustedPersonalAllowance(income) + RULES.marriageAllowance };
  }
  if (direction === 'transferring') {
    return { eligible: true, impact: -RULES.marriageAllowance * RULES.basicRate, direction, adjustedPA: Math.max(0, adjustedPersonalAllowance(income) - RULES.marriageAllowance) };
  }
  return { eligible: false, impact: 0, direction };
}

// ─── Pension Annual Allowance taper ────────────────────────────────
export function taperedAnnualAllowance({ thresholdIncome = 0, adjustedIncome = 0 } = {}) {
  if (thresholdIncome <= RULES.pensionThresholdIncome) return { aa: RULES.pensionAnnualAllowance, tapered: false, thresholdIncome, adjustedIncome };
  if (adjustedIncome <= RULES.pensionAATaperStart) return { aa: RULES.pensionAnnualAllowance, tapered: false, thresholdIncome, adjustedIncome };
  const reduction = Math.floor((adjustedIncome - RULES.pensionAATaperStart) / 2);
  const aa = Math.max(RULES.pensionAATaperFloor, RULES.pensionAnnualAllowance - reduction);
  return { aa, tapered: true, thresholdIncome, adjustedIncome, reduction };
}

// ─── Carry-forward AA ──────────────────────────────────────────────
export function carryForwardAA({ priorYears = [0, 0, 0], thresholdIncome = 0, adjustedIncome = 0 } = {}) {
  const years = priorYears.slice(0, 3);
  const available = years.reduce((s, x) => s + (+x || 0), 0);
  const t = taperedAnnualAllowance({ thresholdIncome, adjustedIncome });
  return { available, years, current: t.aa, tapered: t.tapered };
}

// ─── IHT (with post-2026 BPR/APR combined cap reform) ─────────────
export function ihtEstimate({ mainHomeValue = 0, otherAssets = 0, bprAssets = 0, aprAssets = 0, liabilities = 0, giftsLast7Years = 0 } = {}) {
  const totalAssets = mainHomeValue + otherAssets + bprAssets + aprAssets - liabilities + giftsLast7Years;
  const bprAprCombined = bprAssets + aprAssets;
  let bprAprRelief = 0;
  if (bprAprCombined > 0) {
    const fullRelief = Math.min(bprAprCombined, RULES.bprAprCap);
    const partialRelief = Math.max(0, bprAprCombined - RULES.bprAprCap) * RULES.bprAprAboveCapRate;
    bprAprRelief = fullRelief + partialRelief;
  }
  const nrb = RULES.ihtNilRateBand;
  const rnrb = mainHomeValue > 0 ? RULES.ihtResidenceNilRateBand : 0;
  const taxable = Math.max(0, totalAssets - bprAprRelief - nrb - rnrb);
  const tax = taxable * RULES.ihtRate;
  return { net: totalAssets, nrb, rnrb, bprAprRelief, bprRelief: Math.min(bprAprRelief, bprAssets), aprRelief: Math.max(0, bprAprRelief - bprAssets), taxable, tax };
}

// ─── Pension projection (compound + annuity + drawdown) ────────────
export function pensionProjection({ currentPot = 0, annualContrib = 0, years = 0, growthRate = 0.05 } = {}) {
  const r = growthRate;
  if (years <= 0) return currentPot;
  const fvPot = currentPot * Math.pow(1 + r, years);
  const fvContribs = r === 0 ? annualContrib * years : annualContrib * ((Math.pow(1 + r, years) - 1) / r);
  return fvPot + fvContribs;
}
export function annuityIncomeFromPot(pot, annuityRate = 0.06) { return pot * annuityRate; }
export function drawdownYears(pot, annualWithdrawal, growthRate = 0.04) {
  let years = 0, bal = pot;
  while (bal > 0 && years < 60) { bal = bal * (1 + growthRate) - annualWithdrawal; years++; if (bal <= 0) break; }
  return years;
}

// ─── Portfolio analysis (buckets + risk score vs ATR target) ───────
export function portfolioAnalysis({ holdings = [], attitudeToRisk = 4 } = {}) {
  const total = holdings.reduce((s, x) => s + (+x.value || 0), 0);
  const target = RULES.atrAllocations[attitudeToRisk] || RULES.atrAllocations[4];
  if (!total) return { total: 0, byClass: {}, byWrapper: {}, riskScore: 0, eq: 0, bond: 0, cash: 0, alt: 0, target, concentration: [] };
  const byClass = {}, byWrapper = {}; let riskWeighted = 0;
  for (const x of holdings) {
    const v = +x.value || 0;
    byClass[x.assetClass] = (byClass[x.assetClass] || 0) + v;
    byWrapper[x.taxWrapper] = (byWrapper[x.taxWrapper] || 0) + v;
    riskWeighted += v * ((ASSET_CLASSES[x.assetClass] && ASSET_CLASSES[x.assetClass].risk) || 2);
  }
  const riskScore = riskWeighted / total;
  let eq = 0, bond = 0, cash = 0, alt = 0;
  for (const k of Object.keys(byClass)) {
    const b = (ASSET_CLASSES[k] && ASSET_CLASSES[k].bucket) || 'alt';
    if (b === 'eq') eq += byClass[k];
    else if (b === 'bond') bond += byClass[k];
    else if (b === 'cash') cash += byClass[k];
    else alt += byClass[k];
  }
  const concentration = holdings.filter(h => (+h.value || 0) / total > 0.20).map(h => ({ label: h.label, pct: (+h.value || 0) / total }));
  return {
    total,
    byClass, byWrapper,
    riskScore,
    eq: eq / total, bond: bond / total, cash: cash / total, alt: alt / total,
    target,
    concentration,
    drift: { eq: (eq / total) - target.eq, bond: (bond / total) - target.bond, cash: (cash / total) - target.cash, alt: (alt / total) - target.alt }
  };
}

// ─── Bed & ISA suggestions (CGT-aware) ─────────────────────────────
export function bedAndIsaSuggestions({ holdings = [], isaUsedThisYear = 0, cgtRealisedThisYear = 0 } = {}) {
  const out = [];
  let isaHeadroom = RULES.isaAllowance - isaUsedThisYear;
  let cgtHeadroom = RULES.cgtAllowance - cgtRealisedThisYear;
  for (const h of holdings) {
    const w = TAX_WRAPPERS[h.taxWrapper];
    if (!w || !w.taxable) continue;
    const value = +h.value || 0;
    const cost = +h.costBasis || 0;
    const gain = value - cost;
    if (gain <= 0 || value <= 100) continue;
    const moveAmount = Math.min(value, isaHeadroom);
    if (moveAmount <= 0) break;
    const moveGain = value > 0 ? gain * (moveAmount / value) : 0;
    const cgtImpact = moveGain <= cgtHeadroom ? 0 : Math.max(0, (moveGain - cgtHeadroom) * RULES.cgtBasicRate);
    out.push({
      holding: h.label, holdingId: h.id,
      moveAmount, moveGain, cgtImpact,
      usesAllowance: Math.min(moveGain, cgtHeadroom),
      remainingIsaAfter: isaHeadroom - moveAmount,
      note: cgtImpact === 0 ? 'Fully within CGT allowance — clean shelter.' : 'Partially over CGT allowance — £' + cgtImpact.toFixed(2) + ' CGT may apply.'
    });
    isaHeadroom -= moveAmount;
    cgtHeadroom = Math.max(0, cgtHeadroom - moveGain);
    if (isaHeadroom <= 0) break;
  }
  return out;
}

// ─── State pension entitlement ─────────────────────────────────────
export function statePensionEstimate({ qualifyingYears = 0 } = {}) {
  const y = Math.min(qualifyingYears, RULES.statePensionQualifyingYears);
  const weekly = (y / RULES.statePensionQualifyingYears) * RULES.statePensionWeekly;
  const annual = weekly * 52;
  const eligible = qualifyingYears >= RULES.statePensionMinYears;
  const yearsToBuy = Math.max(0, RULES.statePensionQualifyingYears - qualifyingYears);
  return { weekly, annual, eligible, qualifyingYears, yearsToBuy, costToTopUp: yearsToBuy * RULES.class3NIcost };
}

// ─── Total-tax facade (single-call convenience) ────────────────────
export function totalTax({
  income = 0, dividendIncome = 0, savingsInterest = 0, rentalIncome = 0,
  cgtRealised = 0, region = 'England',
  marriageAllowance = { direction: 'none', claimed: false },
  hicbc = { childBenefitClaimed: 0 }
} = {}) {
  const ma = marriageAllowanceImpact({ ...marriageAllowance, income });
  const paAdj = ma.adjustedPA != null ? ma.adjustedPA : adjustedPersonalAllowance(income);
  const it = incomeTax(income, region, paAdj);
  const ni = nationalInsurance(income);
  const dt = dividendTax(dividendIncome, income);
  const ct = capitalGainsTax(cgtRealised, income);
  const hi = hicbcCharge({ adjustedNetIncome: income, childBenefitClaimed: hicbc.childBenefitClaimed });
  const maImpact = ma.eligible ? (ma.direction === 'receiving' ? -RULES.marriageAllowance * RULES.basicRate : 0) : 0;
  const grossIncome = income + dividendIncome + savingsInterest + rentalIncome + cgtRealised;
  const totalLiability = it.tax + ni.ni + dt.tax + ct.tax + (hi.charge || 0) + maImpact;
  return {
    region, taxYear: TAX_YEAR,
    incomeTax: it.tax, bands: it.bands, paUsed: it.paUsed, marginalRate: it.marginalRate,
    ni: ni.ni, dividendTax: dt.tax, cgt: ct.tax,
    hicbc: hi.charge || 0, hicbcDetails: hi,
    marriageAllowance: maImpact, marriageAllowanceDetails: ma,
    grossIncome, totalLiability,
    effectiveRate: grossIncome > 0 ? totalLiability / grossIncome : 0
  };
}

export default {
  VERSION, TAX_YEAR, RULES, ASSET_CLASSES, TAX_WRAPPERS,
  adjustedPersonalAllowance, incomeTaxEngland, incomeTaxScotland, incomeTax,
  nationalInsurance, dividendTax, capitalGainsTax,
  hicbcCharge, marriageAllowanceImpact,
  taperedAnnualAllowance, carryForwardAA,
  ihtEstimate,
  pensionProjection, annuityIncomeFromPot, drawdownYears,
  portfolioAnalysis, bedAndIsaSuggestions,
  statePensionEstimate, totalTax
};
