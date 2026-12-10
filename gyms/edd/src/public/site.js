/* Page behaviour for the simulated sites. Every page also works without it. */
(function () {
  "use strict";

  /* Follow-up questions: <div data-show-when="field=Y"> shows while the named
     control has that value. "field=a|b" matches either; "field" alone matches
     a ticked checkbox. */
  function currentValue(name) {
    var nodes = document.getElementsByName(name);
    var values = [];
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.type === "radio" || n.type === "checkbox") {
        if (n.checked) values.push(n.value);
      } else {
        values.push(n.value);
      }
    }
    return values;
  }

  function applyShowWhen() {
    var blocks = document.querySelectorAll("[data-show-when]");
    for (var i = 0; i < blocks.length; i++) {
      var rule = blocks[i].getAttribute("data-show-when") || "";
      var eq = rule.indexOf("=");
      var name = eq === -1 ? rule : rule.slice(0, eq);
      var wanted = eq === -1 ? null : rule.slice(eq + 1).split("|");
      var values = currentValue(name);
      var show = wanted === null ? values.length > 0 : values.some(function (v) { return wanted.indexOf(v) !== -1; });
      blocks[i].hidden = !show;
    }
  }

  document.addEventListener("change", applyShowWhen);
  applyShowWhen();

  /* "Show" toggles on password-style fields. */
  document.addEventListener("click", function (event) {
    var t = event.target;
    if (!(t instanceof HTMLElement) || !t.hasAttribute("data-toggle-show")) return;
    var input = document.getElementById(t.getAttribute("data-toggle-show"));
    if (!input) return;
    var hidden = input.getAttribute("type") === "password";
    input.setAttribute("type", hidden ? "text" : "password");
    t.textContent = hidden ? "Hide" : "Show";
    t.setAttribute("aria-pressed", hidden ? "true" : "false");
  });

  /* Move focus to the error summary so screen readers and agents land on it. */
  var summary = document.getElementById("error-summary");
  if (summary) summary.focus();

  /* Session timeout: a warning dialog, then the session ends. The server is
     the judge; this only mirrors its clock. */
  var body = document.body;
  var total = parseFloat(body.getAttribute("data-timeout-minutes") || "");
  var warn = parseFloat(body.getAttribute("data-timeout-warn") || "");
  var dialog = document.getElementById("timeout-dialog");
  if (dialog && isFinite(total) && isFinite(warn) && total > 0) {
    var remaining = document.getElementById("timeout-remaining");
    var warnTimer, endTimer, tick;
    var arm = function () {
      clearTimeout(warnTimer);
      clearTimeout(endTimer);
      clearInterval(tick);
      dialog.classList.remove("open");
      var endAt = Date.now() + total * 60000;
      warnTimer = setTimeout(function () {
        dialog.classList.add("open");
        var update = function () {
          var left = Math.max(0, Math.ceil((endAt - Date.now()) / 60000));
          if (remaining) remaining.textContent = String(left);
        };
        update();
        tick = setInterval(update, 5000);
      }, Math.max(0, warn) * 60000);
      endTimer = setTimeout(function () {
        window.location.href = "/myedd/s/login";
      }, total * 60000 + 1500);
    };
    arm();
    var keep = document.getElementById("timeout-continue");
    if (keep) {
      keep.addEventListener("click", function (event) {
        event.preventDefault();
        fetch("/sdio/keepalive", { credentials: "same-origin" }).then(function (r) {
          if (r.ok) arm();
          else window.location.href = "/myedd/s/login";
        });
      });
    }
  }
})();
