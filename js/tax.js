// Indian income-tax estimator for individuals under 60 (resident), FY 2026-27 (AY 2027-28).
// Pure functions so they can be unit-tested. Estimates only.
(function (root) {
  var NEW_SLABS = [[400000, 0], [800000, 0.05], [1200000, 0.10], [1600000, 0.15], [2000000, 0.20], [2400000, 0.25], [Infinity, 0.30]];
  var OLD_SLABS = [[250000, 0], [500000, 0.05], [1000000, 0.20], [Infinity, 0.30]];

  function slabTax(income, slabs) {
    var tax = 0, prev = 0;
    for (var i = 0; i < slabs.length; i++) {
      var top = slabs[i][0], rate = slabs[i][1];
      if (income > prev) tax += (Math.min(income, top) - prev) * rate;
      prev = top;
      if (income <= top) break;
    }
    return tax;
  }

  // inputs (all in rupees, per year):
  // salary, otherIncome, otherGainsSlab (gold ETF <12m, debt funds, foreign shares etc. taxed at slab),
  // stcgEquity (listed equity / equity MF <= 12 months), ltcgEquity (> 12 months),
  // crypto (net gains on virtual digital assets), deductions (old regime only: 80C, 80D, HRA etc.)
  function compute(regime, i) {
    var n = function (k) { return Math.max(0, Number(i[k]) || 0); };
    var salary = n("salary"), other = n("otherIncome"), otherGains = n("otherGainsSlab");
    var stcg = n("stcgEquity"), ltcg = n("ltcgEquity"), crypto = n("crypto"), ded = n("deductions");
    var isNew = regime === "new";

    var std = salary > 0 ? Math.min(salary, isNew ? 75000 : 50000) : 0;
    var ordinary = salary + other + otherGains;
    var taxableOrd = Math.max(0, ordinary - std - (isNew ? 0 : ded));

    var normalTax = slabTax(taxableOrd, isNew ? NEW_SLABS : OLD_SLABS);
    var special = stcg * 0.20 + Math.max(0, ltcg - 125000) * 0.125 + crypto * 0.30;
    var totalIncome = taxableOrd + stcg + ltcg + crypto;

    var rebate = 0;
    if (isNew) {
      if (totalIncome <= 1200000) rebate = Math.min(normalTax, 60000);
      else if (special === 0 && normalTax > taxableOrd - 1200000) rebate = normalTax - (taxableOrd - 1200000); // marginal relief
    } else if (totalIncome <= 500000) {
      rebate = Math.min(normalTax, 12500);
    }
    normalTax = Math.max(0, normalTax - rebate);

    var beforeCess = normalTax + special;
    var cess = beforeCess * 0.04;
    var total = beforeCess + cess;
    var gross = salary + other + otherGains + stcg + ltcg + crypto;
    return {
      regime: regime, standardDeduction: std, taxableOrdinary: taxableOrd, normalTax: normalTax,
      rebate: rebate, specialTax: special, cess: cess, total: total,
      effectiveRate: gross > 0 ? total / gross : 0, grossIncome: gross,
      surchargeWarning: totalIncome > 5000000
    };
  }

  // Future value of a monthly SIP with optional yearly step-up. Returns yearly series.
  function sip(monthly, annualReturn, years, stepUp, inflation) {
    var r = Math.pow(1 + annualReturn / 100, 1 / 12) - 1;
    var bal = 0, invested = 0, m = monthly, series = [{ year: 0, invested: 0, value: 0 }];
    for (var y = 1; y <= years; y++) {
      for (var k = 0; k < 12; k++) { bal = (bal + m) * (1 + r); invested += m; }
      series.push({ year: y, invested: invested, value: bal });
      m = m * (1 + (stepUp || 0) / 100);
    }
    var real = bal / Math.pow(1 + (inflation || 0) / 100, years);
    return { invested: invested, value: bal, gains: bal - invested, real: real, series: series };
  }

  var api = { compute: compute, slabTax: slabTax, sip: sip, NEW_SLABS: NEW_SLABS, OLD_SLABS: OLD_SLABS };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.VeridianTax = api;
})(typeof window !== "undefined" ? window : globalThis);
