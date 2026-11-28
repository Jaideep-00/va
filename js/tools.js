// Interactive tools: risk quiz, allocation planner, screener, SIP calculator, tax estimator.
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var T = window.VeridianTax;
  var inr = function (v) { return "₹" + Math.round(v).toLocaleString("en-IN"); };
  var pct = function (v, d) { return v.toFixed(d == null ? 1 : d) + "%"; };
  var num = function (id) { var el = $(id); return el ? Math.max(0, parseFloat(el.value) || 0) : 0; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  /* ---------- Profiles ---------- */
  var PROFILES = [
    { key: "conservative", name: "Conservative", maxRisk: 1, alloc: { equity: 20, debt: 65, gold: 15, crypto: 0 },
      blurb: "You value stability over growth. Capital protection matters more than the highest return." },
    { key: "moderate", name: "Moderate", maxRisk: 2, alloc: { equity: 40, debt: 45, gold: 13, crypto: 2 },
      blurb: "You want steady growth and can accept some ups and downs along the way." },
    { key: "growth", name: "Growth", maxRisk: 3, alloc: { equity: 60, debt: 25, gold: 12, crypto: 3 },
      blurb: "You are investing for the long term and can sit through large temporary falls." },
    { key: "aggressive", name: "Aggressive", maxRisk: 4, alloc: { equity: 70, debt: 12, gold: 12, crypto: 6 },
      blurb: "You aim for maximum long-term growth and accept big swings, including possible deep losses." }
  ];
  var CLASS_INFO = {
    equity: { label: "Global equity", cls: "c1", ideas: "Broad index ETFs or funds (world or S&P 500), plus a few large, diversified companies. Check the Liberalised Remittance Scheme (LRS) limits and TCS rules, or look at India-listed international funds, which may have subscription limits." },
    debt: { label: "Debt and cash", cls: "c2", ideas: "Short-duration debt funds, bank fixed deposits, PPF, T-bill style funds. This part pays for emergencies and short-term goals." },
    gold: { label: "Gold and commodities", cls: "c3", ideas: "Gold ETFs are the simplest option. Treat silver or oil as small satellite positions, not core holdings." },
    crypto: { label: "Crypto", cls: "c4", ideas: "Only large-cap coins (such as Bitcoin or Ethereum), only through exchanges registered with FIU-IND, and only money you can afford to lose. Gains are taxed at a flat 30%." }
  };

  function savedProfile() {
    try { var k = localStorage.getItem("veridian.profile"); return PROFILES.filter(function (p) { return p.key === k; })[0] || null; } catch (e) { return null; }
  }
  function saveProfile(k) { try { localStorage.setItem("veridian.profile", k); } catch (e) {} }

  /* ---------- Tabs ---------- */
  var tabs = document.querySelectorAll(".tab");
  function showTab(name) {
    tabs.forEach(function (t) { t.setAttribute("aria-selected", t.dataset.tab === name); });
    document.querySelectorAll(".panel").forEach(function (p) { p.hidden = p.id !== "p-" + name; });
    if (location.hash !== "#" + name) history.replaceState(null, "", "#" + name);
    if (name === "alloc") renderAlloc();
    if (name === "screen") renderScreen();
  }
  tabs.forEach(function (t) { t.addEventListener("click", function () { showTab(t.dataset.tab); }); });

  /* ---------- Risk quiz ---------- */
  var QUIZ = [
    { q: "How old are you?", o: ["Over 60", "46 to 60", "31 to 45", "Under 31"] },
    { q: "When will you need most of this money?", o: ["In under 3 years", "In 3 to 5 years", "In 5 to 10 years", "In more than 10 years"] },
    { q: "What is your main goal?", o: ["Protect what I have", "Earn a bit more than a fixed deposit", "Grow wealth steadily", "Grow wealth as much as possible"] },
    { q: "How stable is your income?", o: ["Irregular or uncertain", "Fairly stable, with some risk", "Stable salary or business", "Very stable, with several sources"] },
    { q: "Do you have 6 months of expenses saved as an emergency fund?", o: ["No", "Partly (1 to 3 months)", "Mostly (3 to 6 months)", "Yes, fully"] },
    { q: "Your portfolio falls 20% in a month. What do you do?", o: ["Sell everything", "Sell some to reduce worry", "Hold and wait", "Buy more while prices are low"] },
    { q: "How experienced are you with investing?", o: ["None", "A little (FDs, a few funds)", "Some (stocks or funds for 3+ years)", "A lot (several market cycles)"] },
    { q: "What share of your total savings will this investment be?", o: ["Almost all of it", "More than half", "Around a quarter", "A small part"] }
  ];

  function buildQuiz() {
    var host = $("quiz-qs");
    if (!host) return;
    host.innerHTML = QUIZ.map(function (q, i) {
      return '<fieldset class="quiz-q"><legend>' + (i + 1) + ". " + esc(q.q) + "</legend>" +
        q.o.map(function (o, j) {
          return '<label class="opt"><input type="radio" name="q' + i + '" value="' + (j + 1) + '" required> ' + esc(o) + "</label>";
        }).join("") + "</fieldset>";
    }).join("");
    $("quiz-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var score = 0, answers = [];
      for (var i = 0; i < QUIZ.length; i++) {
        var v = parseInt(document.querySelector('input[name="q' + i + '"]:checked').value, 10);
        answers.push(v); score += v;
      }
      var idx = score <= 14 ? 0 : score <= 20 ? 1 : score <= 26 ? 2 : 3;
      var capped = false;
      if ((answers[1] === 1 || answers[4] === 1) && idx > 1) { idx = 1; capped = true; }
      var p = PROFILES[idx];
      saveProfile(p.key);
      var a = p.alloc;
      $("quiz-result").hidden = false;
      $("quiz-result").innerHTML =
        '<h3>Your profile: ' + p.name + "</h3><p>" + p.blurb + "</p>" +
        (capped ? '<div class="notice"><b>Adjusted:</b> your answers suggest a higher risk appetite, but needing the money within 3 years or having no emergency fund calls for a more cautious mix. Build the emergency fund first.</div>' : "") +
        "<p>A typical starting mix for this profile is " + Object.keys(a).filter(function (k) { return a[k] > 0; }).map(function (k) { return a[k] + "% " + CLASS_INFO[k].label.toLowerCase(); }).join(", ") + ".</p>" +
        '<p><a class="btn btn-ink" href="#alloc" data-go="alloc">Plan my portfolio</a> <a class="btn btn-line" href="#screen" data-go="screen">See matching assets</a></p>' +
        '<p class="hint">Score ' + score + " out of 32. This is an educational estimate, not personalised advice.</p>";
      $("quiz-result").querySelectorAll("[data-go]").forEach(function (b) {
        b.addEventListener("click", function (ev) { ev.preventDefault(); showTab(b.dataset.go); window.scrollTo({ top: 0 }); });
      });
      $("quiz-result").scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }

  /* ---------- Allocation planner ---------- */
  function fillProfileSelect(id) {
    var sel = $(id); if (!sel) return;
    sel.innerHTML = PROFILES.map(function (p) { return '<option value="' + p.key + '">' + p.name + "</option>"; }).join("");
    var sp = savedProfile(); sel.value = sp ? sp.key : "moderate";
  }
  function renderAlloc() {
    if (!$("al-out")) return;
    var amount = num("al-amount"), horizon = num("al-horizon");
    var p = PROFILES.filter(function (x) { return x.key === $("al-profile").value; })[0];
    var a = JSON.parse(JSON.stringify(p.alloc)), note = "";
    if (horizon < 3) {
      var moved = Math.min(a.equity, 15);
      a.equity -= moved; a.debt += moved + a.crypto; a.crypto = 0;
      note = '<div class="notice"><b>Short horizon:</b> with under 3 years to go, we shifted 15 points from equity to debt and removed crypto. Falls near the time you need the money are hard to recover from.</div>';
    }
    var keys = ["equity", "debt", "gold", "crypto"];
    var bar = keys.filter(function (k) { return a[k] > 0; }).map(function (k) { return '<span class="' + CLASS_INFO[k].cls + '" style="width:' + a[k] + '%" title="' + CLASS_INFO[k].label + " " + a[k] + '%"></span>'; }).join("");
    var legend = keys.filter(function (k) { return a[k] > 0; }).map(function (k) { return '<span><i class="' + CLASS_INFO[k].cls + '"></i>' + CLASS_INFO[k].label + " " + a[k] + "%</span>"; }).join("");
    var rows = keys.map(function (k) {
      return "<tr><td>" + CLASS_INFO[k].label + '</td><td class="r num">' + a[k] + '%</td><td class="r num">' + inr(amount * a[k] / 100) + "</td><td>" + CLASS_INFO[k].ideas + "</td></tr>";
    }).join("");
    $("al-out").innerHTML = note +
      '<div class="bar" role="img" aria-label="Allocation bar">' + bar + '</div><div class="legend">' + legend + "</div>" +
      '<div class="table-wrap" style="margin-top:18px"><table class="data"><thead><tr><th>Asset class</th><th class="r">Share</th><th class="r">Amount</th><th>Example ways to hold it</th></tr></thead><tbody>' + rows + "</tbody></table></div>" +
      '<p class="hint" style="margin-top:10px">Examples describe types of investment, not specific recommendations. Rebalance once a year, and check tax first (see the tax estimator).</p>';
  }

  /* ---------- Screener ---------- */
  // Illustrative reference data (NOT a live feed). risk: 1 low to 4 very high.
  var UNIVERSE = [
    { sym: "VT", name: "Total world stock ETF", type: "ETF", region: "Global", risk: 2, vol: 15, yld: 1.8, pe: 19 },
    { sym: "SPY", name: "S&P 500 ETF", type: "ETF", region: "US", risk: 2, vol: 16, yld: 1.2, pe: 24 },
    { sym: "QQQ", name: "Nasdaq-100 ETF", type: "ETF", region: "US", risk: 3, vol: 21, yld: 0.6, pe: 31 },
    { sym: "VXUS", name: "International ex-US ETF", type: "ETF", region: "Global", risk: 2, vol: 15, yld: 2.9, pe: 15 },
    { sym: "VNQ", name: "Real estate ETF", type: "ETF", region: "US", risk: 3, vol: 19, yld: 3.9, pe: null },
    { sym: "MSFT", name: "Microsoft", type: "Stock", region: "US", risk: 3, vol: 23, yld: 0.8, pe: 33 },
    { sym: "AAPL", name: "Apple", type: "Stock", region: "US", risk: 3, vol: 25, yld: 0.5, pe: 31 },
    { sym: "NVDA", name: "NVIDIA", type: "Stock", region: "US", risk: 4, vol: 46, yld: 0.03, pe: 38 },
    { sym: "JNJ", name: "Johnson & Johnson", type: "Stock", region: "US", risk: 2, vol: 15, yld: 3.1, pe: 16 },
    { sym: "KO", name: "Coca-Cola", type: "Stock", region: "US", risk: 1, vol: 14, yld: 3.0, pe: 22 },
    { sym: "PG", name: "Procter & Gamble", type: "Stock", region: "US", risk: 1, vol: 14, yld: 2.5, pe: 25 },
    { sym: "BND", name: "Total bond market ETF", type: "Debt", region: "US", risk: 1, vol: 5, yld: 3.6, pe: null },
    { sym: "SGOV", name: "Treasury bill ETF", type: "Debt", region: "US", risk: 1, vol: 1, yld: 4.2, pe: null },
    { sym: "GLD", name: "Gold ETF", type: "Commodity", region: "Global", risk: 2, vol: 15, yld: 0, pe: null },
    { sym: "SLV", name: "Silver ETF", type: "Commodity", region: "Global", risk: 3, vol: 28, yld: 0, pe: null },
    { sym: "USO", name: "Crude oil ETF", type: "Commodity", region: "Global", risk: 4, vol: 35, yld: 0, pe: null },
    { sym: "BTC", name: "Bitcoin", type: "Crypto", region: "Global", risk: 4, vol: 55, yld: 0, pe: null },
    { sym: "ETH", name: "Ethereum", type: "Crypto", region: "Global", risk: 4, vol: 70, yld: 0, pe: null }
  ];
  var RISK_LABEL = { 1: "Low", 2: "Medium", 3: "High", 4: "Very high" };

  function renderScreen() {
    if (!$("sc-out")) return;
    var sp = savedProfile();
    $("sc-profile-note").innerHTML = sp
      ? "Your saved profile is <strong>" + sp.name + "</strong>. Assets up to risk level " + sp.maxRisk + " are marked as a fit."
      : 'You have not taken the risk quiz yet. <a href="#quiz" id="sc-go-quiz">Take it first</a> so we can mark assets that fit you.';
    var g = $("sc-go-quiz"); if (g) g.onclick = function (e) { e.preventDefault(); showTab("quiz"); };
    var type = $("sc-type").value, maxRisk = parseInt($("sc-risk").value, 10), minY = num("sc-yield"), maxPE = num("sc-pe"), sort = $("sc-sort").value;
    var list = UNIVERSE.filter(function (u) {
      if (type !== "all" && u.type !== type) return false;
      if (u.risk > maxRisk) return false;
      if (u.yld < minY) return false;
      if (maxPE > 0 && (u.pe == null || u.pe > maxPE)) return false;
      return true;
    });
    list.sort(function (a, b) {
      if (sort === "yield") return b.yld - a.yld;
      if (sort === "vol") return a.vol - b.vol;
      return a.risk - b.risk || b.yld - a.yld;
    });
    if (!list.length) { $("sc-out").innerHTML = '<div class="empty">No assets match these filters. Raise the maximum risk level or lower the minimum yield.</div>'; return; }
    $("sc-out").innerHTML = '<div class="table-wrap"><table class="data"><thead><tr><th>Symbol</th><th>Name</th><th>Type</th><th>Risk</th><th class="r">Volatility</th><th class="r">Yield</th><th class="r">P/E</th><th>Your profile</th></tr></thead><tbody>' +
      list.map(function (u) {
        var fit = sp ? (u.risk <= sp.maxRisk ? '<span class="tag">Fits</span>' : '<span class="tag no">Above your risk level</span>') : '<span class="muted">-</span>';
        return "<tr><td><strong>" + u.sym + "</strong></td><td>" + esc(u.name) + "</td><td>" + u.type + "</td><td>" + RISK_LABEL[u.risk] + '</td><td class="r num">' + u.vol + '%</td><td class="r num">' + pct(u.yld) + '</td><td class="r num">' + (u.pe == null ? "-" : u.pe) + "</td><td>" + fit + "</td></tr>";
      }).join("") + "</tbody></table></div>";
  }

  /* ---------- SIP calculator ---------- */
  function renderSip() {
    if (!$("sip-out")) return;
    var yrs = Math.max(1, Math.min(50, Math.round(num("sip-yrs")) || 1));
    var r = T.sip(num("sip-amt"), num("sip-ret"), yrs, num("sip-step"), num("sip-inf"));
    var W = 560, H = 240, pad = { l: 56, r: 12, t: 12, b: 28 };
    var max = Math.max(r.value, 1), n = r.series.length - 1 || 1;
    var x = function (i) { return pad.l + (W - pad.l - pad.r) * i / n; };
    var y = function (v) { return pad.t + (H - pad.t - pad.b) * (1 - v / max); };
    var path = function (k) { return r.series.map(function (s, i) { return (i ? "L" : "M") + x(i).toFixed(1) + " " + y(s[k]).toFixed(1); }).join(" "); };
    var ticks = [0, .5, 1].map(function (f) { return '<line x1="' + pad.l + '" x2="' + (W - pad.r) + '" y1="' + y(max * f) + '" y2="' + y(max * f) + '" stroke="#D5DDE6"/><text x="' + (pad.l - 6) + '" y="' + (y(max * f) + 4) + '" text-anchor="end">' + (max * f >= 1e7 ? (max * f / 1e7).toFixed(1) + " Cr" : max * f >= 1e5 ? (max * f / 1e5).toFixed(1) + " L" : Math.round(max * f)) + "</text>"; }).join("");
    $("sip-out").innerHTML =
      '<div class="kpis"><div class="kpi"><b class="num">' + inr(r.value) + "</b><span>Estimated value</span></div>" +
      '<div class="kpi"><b class="num">' + inr(r.invested) + "</b><span>Total invested</span></div>" +
      '<div class="kpi"><b class="num">' + inr(r.gains) + "</b><span>Estimated gains</span></div>" +
      '<div class="kpi"><b class="num">' + inr(r.real) + "</b><span>Value in today's money</span></div></div>" +
      '<svg class="chart" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Growth of investment over time" width="100%">' + ticks +
      '<path d="' + path("invested") + '" fill="none" stroke="#4B7BA8" stroke-width="2.5"/><path d="' + path("value") + '" fill="none" stroke="#E8A317" stroke-width="3"/>' +
      '<text x="' + pad.l + '" y="' + (H - 8) + '">Year 0</text><text x="' + (W - pad.r) + '" y="' + (H - 8) + '" text-anchor="end">Year ' + yrs + "</text></svg>" +
      '<div class="legend"><span><i style="background:#E8A317"></i>Value</span><span><i style="background:#4B7BA8"></i>Invested</span></div>' +
      '<p class="hint" style="margin-top:10px">Returns are assumptions, not forecasts. Real returns vary and can be negative. Gains are before tax.</p>';
  }

  /* ---------- Tax estimator ---------- */
  function renderTax() {
    if (!$("tx-out")) return;
    var input = { salary: num("tx-salary"), otherIncome: num("tx-other"), deductions: num("tx-ded"), stcgEquity: num("tx-stcg"), ltcgEquity: num("tx-ltcg"), otherGainsSlab: num("tx-slab"), crypto: num("tx-crypto") };
    var nw = T.compute("new", input), old = T.compute("old", input);
    var better = nw.total <= old.total ? "new" : "old";
    var diff = Math.abs(nw.total - old.total);
    function col(r, label) {
      return "<tr><td>" + label + '</td><td class="r num">' + inr(r[0]) + '</td><td class="r num">' + inr(r[1]) + "</td></tr>";
    }
    var rows = [
      col([nw.standardDeduction, old.standardDeduction], "Standard deduction"),
      col([nw.taxableOrdinary, old.taxableOrdinary], "Taxable ordinary income"),
      col([nw.normalTax + nw.rebate, old.normalTax + old.rebate], "Tax at slab rates"),
      col([-nw.rebate, -old.rebate], "Rebate (Section 87A and marginal relief)"),
      col([nw.specialTax, old.specialTax], "Tax on capital gains and crypto"),
      col([nw.cess, old.cess], "Health and education cess (4%)")
    ].join("");
    $("tx-out").innerHTML =
      '<div class="kpis"><div class="kpi"><b class="num">' + inr(nw.total) + "</b><span>Total tax, new regime</span></div>" +
      '<div class="kpi"><b class="num">' + inr(old.total) + "</b><span>Total tax, old regime</span></div>" +
      '<div class="kpi"><b class="num">' + pct(Math.min(nw.effectiveRate, old.effectiveRate) * 100) + "</b><span>Lowest effective rate</span></div></div>" +
      "<p><strong>" + (nw.total === old.total ? "Both regimes give the same tax." : "The " + better + " regime is lower by " + inr(diff) + ".") + "</strong></p>" +
      '<div class="table-wrap"><table class="data"><thead><tr><th>Step</th><th class="r">New regime</th><th class="r">Old regime</th></tr></thead><tbody>' + rows +
      '<tr><td><strong>Total tax</strong></td><td class="r num"><strong>' + inr(nw.total) + '</strong></td><td class="r num"><strong>' + inr(old.total) + "</strong></td></tr></tbody></table></div>" +
      (nw.surchargeWarning ? '<div class="notice"><b>High income:</b> surcharge applies above ₹50 lakh and is not included here. Ask a tax professional.</div>' : "") +
      (input.crypto > 0 ? '<div class="notice"><b>Crypto:</b> losses cannot be set off against other income, and 1% TDS applies on transfers above the threshold. Only the cost of acquisition is deductible.</div>' : "") +
      '<p class="hint" style="margin-top:10px">Assumes a resident individual under 60. Estimate only. See the notes below the calculator for what it leaves out.</p>';
  }

  /* ---------- Wire up ---------- */
  function bind(ids, fn) { ids.forEach(function (id) { var el = $(id); if (el) el.addEventListener("input", fn); }); }
  buildQuiz();
  fillProfileSelect("al-profile");
  bind(["al-amount", "al-profile", "al-horizon"], renderAlloc);
  bind(["sc-type", "sc-risk", "sc-yield", "sc-pe", "sc-sort"], renderScreen);
  bind(["sip-amt", "sip-ret", "sip-yrs", "sip-step", "sip-inf"], renderSip);
  bind(["tx-salary", "tx-other", "tx-ded", "tx-stcg", "tx-ltcg", "tx-slab", "tx-crypto"], renderTax);
  var sp = savedProfile();
  if ($("sc-risk") && sp) $("sc-risk").value = String(sp.maxRisk);
  renderSip(); renderTax(); renderAlloc(); renderScreen();
  var start = (location.hash || "#quiz").slice(1);
  showTab(["quiz", "alloc", "screen", "sip", "tax"].indexOf(start) >= 0 ? start : "quiz");
})();
