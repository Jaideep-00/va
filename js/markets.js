// Market data: live when keys/network allow, otherwise clearly labelled sample data.
(function () {
  var CFG = window.VERIDIAN_CONFIG || {};

  // Sample values are illustrative only and are NOT current prices.
  var SAMPLE = {
    stocks: [
      { sym: "AAPL", name: "Apple", price: 232.4, chg: 0.6, cur: "USD" },
      { sym: "MSFT", name: "Microsoft", price: 498.1, chg: -0.3, cur: "USD" },
      { sym: "NVDA", name: "NVIDIA", price: 171.8, chg: 1.4, cur: "USD" },
      { sym: "GOOGL", name: "Alphabet", price: 214.6, chg: 0.2, cur: "USD" },
      { sym: "AMZN", name: "Amazon", price: 228.3, chg: -0.8, cur: "USD" },
      { sym: "SPY", name: "S&P 500 ETF", price: 612.5, chg: 0.3, cur: "USD" },
      { sym: "QQQ", name: "Nasdaq-100 ETF", price: 541.9, chg: 0.5, cur: "USD" }
    ],
    commodities: [
      { sym: "GLD", name: "Gold (SPDR Gold ETF)", price: 289.7, chg: 0.4, cur: "USD" },
      { sym: "SLV", name: "Silver (iShares ETF)", price: 31.2, chg: 0.9, cur: "USD" },
      { sym: "USO", name: "Crude oil (US Oil Fund)", price: 72.4, chg: -1.1, cur: "USD" }
    ],
    crypto: [
      { sym: "BTC", id: "bitcoin", name: "Bitcoin", price: 96500, chg: 1.2, cur: "USD", inr: 8100000 },
      { sym: "ETH", id: "ethereum", name: "Ethereum", price: 3550, chg: 0.7, cur: "USD", inr: 298000 },
      { sym: "SOL", id: "solana", name: "Solana", price: 215, chg: -2.1, cur: "USD", inr: 18000 },
      { sym: "XRP", id: "ripple", name: "XRP", price: 2.4, chg: 0.3, cur: "USD", inr: 201 }
    ],
    forex: [
      { sym: "USD/INR", name: "US dollar", price: 84.9, chg: null, cur: "INR" },
      { sym: "EUR/INR", name: "Euro", price: 92.1, chg: null, cur: "INR" },
      { sym: "GBP/INR", name: "British pound", price: 108.3, chg: null, cur: "INR" },
      { sym: "JPY/INR", name: "Japanese yen (per 100)", price: 55.4, chg: null, cur: "INR" }
    ]
  };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function withTimeout(url, opts) {
    var c = new AbortController();
    var t = setTimeout(function () { c.abort(); }, 8000);
    opts = opts || {}; opts.signal = c.signal;
    return fetch(url, opts).then(function (r) {
      clearTimeout(t);
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    });
  }

  function liveQuotes(list) {
    var key = CFG.FINNHUB_KEY;
    return Promise.all(list.map(function (it) {
      return withTimeout("https://finnhub.io/api/v1/quote?symbol=" + encodeURIComponent(it.sym) + "&token=" + key)
        .then(function (q) {
          if (!q || !q.c) throw new Error("no data");
          return { sym: it.sym, name: it.name, price: q.c, chg: q.dp, cur: "USD" };
        });
    }));
  }

  function liveCrypto() {
    var ids = SAMPLE.crypto.map(function (c) { return c.id; }).join(",");
    var headers = CFG.COINGECKO_KEY ? { "x-cg-demo-api-key": CFG.COINGECKO_KEY } : {};
    return withTimeout("https://api.coingecko.com/api/v3/simple/price?ids=" + ids + "&vs_currencies=usd,inr&include_24hr_change=true", { headers: headers })
      .then(function (d) {
        return SAMPLE.crypto.map(function (c) {
          var r = d[c.id];
          if (!r) throw new Error("missing " + c.id);
          return { sym: c.sym, id: c.id, name: c.name, price: r.usd, chg: r.usd_24h_change, cur: "USD", inr: r.inr };
        });
      });
  }

  function liveForex() {
    return withTimeout("https://api.frankfurter.app/latest?from=INR&to=USD,EUR,GBP,JPY").then(function (d) {
      var r = d.rates;
      return [
        { sym: "USD/INR", name: "US dollar", price: 1 / r.USD, chg: null, cur: "INR" },
        { sym: "EUR/INR", name: "Euro", price: 1 / r.EUR, chg: null, cur: "INR" },
        { sym: "GBP/INR", name: "British pound", price: 1 / r.GBP, chg: null, cur: "INR" },
        { sym: "JPY/INR", name: "Japanese yen (per 100)", price: 100 / r.JPY, chg: null, cur: "INR" }
      ];
    });
  }

  function getMarkets() {
    var out = clone(SAMPLE);
    var live = { stocks: false, commodities: false, crypto: false, forex: false };
    var jobs = [];
    if (CFG.FINNHUB_KEY) {
      jobs.push(liveQuotes(SAMPLE.stocks).then(function (r) { out.stocks = r; live.stocks = true; }).catch(function () {}));
      jobs.push(liveQuotes(SAMPLE.commodities).then(function (r) { out.commodities = r; live.commodities = true; }).catch(function () {}));
    }
    jobs.push(liveCrypto().then(function (r) { out.crypto = r; live.crypto = true; }).catch(function () {}));
    jobs.push(liveForex().then(function (r) { out.forex = r; live.forex = true; }).catch(function () {}));
    return Promise.all(jobs).then(function () { return { data: out, live: live, at: new Date() }; });
  }

  function money(v, cur) {
    if (v == null) return "-";
    var digits = v >= 1000 ? 0 : 2;
    var sym = cur === "INR" ? "₹" : "$";
    return sym + Number(v).toLocaleString(cur === "INR" ? "en-IN" : "en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  }
  function change(c) {
    if (c == null) return '<span class="muted">-</span>';
    var cls = c >= 0 ? "up" : "down";
    return '<span class="' + cls + '">' + (c >= 0 ? "+" : "") + c.toFixed(2) + "%</span>";
  }

  window.VeridianMarkets = { getMarkets: getMarkets, money: money, change: change, SAMPLE: SAMPLE };
})();
