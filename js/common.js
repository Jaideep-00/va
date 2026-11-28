// Shared header and footer for every page
(function () {
  var page = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  var links = [
    ["index.html", "Home"], ["markets.html", "Markets"], ["tools.html", "Tools"],
    ["learn.html", "Learn"], ["about.html", "About"]
  ];
  var mark = '<svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><rect width="34" height="34" rx="6" fill="#E8A317"/><path d="M7 24 L14 16 L19 20 L27 9" fill="none" stroke="#0E2238" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var nav = links.map(function (l) {
    return '<a href="' + l[0] + '"' + (page === l[0] ? ' aria-current="page"' : "") + ">" + l[1] + "</a>";
  }).join("");
  var header =
    '<a class="skip" href="#main">Skip to content</a>' +
    '<header class="site-header"><div class="wrap">' +
    '<a class="brand" href="index.html">' + mark + '<span>Veridian Advisory<small>Markets, risk and tax</small></span></a>' +
    '<button class="menu-btn" aria-expanded="false" aria-controls="nav">Menu</button>' +
    '<nav class="nav" id="nav" aria-label="Main">' + nav +
    '<a class="cta" href="contact.html"' + (page === "contact.html" ? ' aria-current="page"' : "") + ">Book a consultation</a></nav>" +
    "</div></header>";
  var footer =
    '<footer class="site-footer"><div class="wrap"><div class="foot-grid">' +
    '<div><h4>Veridian Advisory</h4><p>Plain-language guidance on global markets, portfolio planning and Indian investment tax.</p></div>' +
    '<div><h4>Explore</h4><ul><li><a href="markets.html">Markets</a></li><li><a href="tools.html">Tools</a></li><li><a href="learn.html">Learn</a></li><li><a href="about.html">About</a></li></ul></div>' +
    '<div><h4>Company</h4><ul><li><a href="contact.html">Contact</a></li><li><a href="disclaimer.html">Disclaimer and risk</a></li></ul></div>' +
    '</div><div class="legal"><p><strong>Important:</strong> Everything on this site is general education, not personalised investment advice or an offer to buy or sell any security. Investments can lose value. Tax figures are estimates based on Indian rules for FY 2026-27 and should be confirmed with a qualified tax professional. [Add your SEBI registration details here if you are a registered adviser.]</p><p>&copy; <span id="yr"></span> Veridian Advisory (placeholder brand).</p></div></div></footer>';
  document.body.insertAdjacentHTML("afterbegin", header);
  document.body.insertAdjacentHTML("beforeend", footer);
  document.getElementById("yr").textContent = new Date().getFullYear();
  var btn = document.querySelector(".menu-btn"), n = document.getElementById("nav");
  btn.addEventListener("click", function () {
    var open = n.classList.toggle("open");
    btn.setAttribute("aria-expanded", open);
  });
})();
