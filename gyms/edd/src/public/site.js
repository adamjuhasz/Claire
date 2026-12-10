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

  /* ---------------- myEDD ---------------- */
  /* The real myEDD pages move by script: anchors have no href. The gym marks
     where each one goes with data-gym-href (a plain move) or data-gym-post
     (an action, sent as a POST). */
  function leave(to) {
    window.location.href = to;
  }

  function openLeaving(to) {
    var template = document.querySelector('template[data-gym="leaving-modal"]');
    if (!template) return leave(to);
    var host = template.parentNode;
    var before = document.activeElement;
    var nodes = Array.prototype.slice.call(template.content.cloneNode(true).childNodes);
    for (var n = 0; n < nodes.length; n++) host.appendChild(nodes[n]);
    var close = function () {
      for (var k = 0; k < nodes.length; k++) if (nodes[k].parentNode === host) host.removeChild(nodes[k]);
      document.removeEventListener("keydown", onKey);
      if (before && before.focus) before.focus();
    };
    var onKey = function (event) {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    var buttons = host.querySelectorAll("section button");
    for (var i = 0; i < buttons.length; i++) {
      (function (button) {
        button.addEventListener("click", function (event) {
          event.stopPropagation();
          close();
          if (button.classList.contains("edd-btn-primary")) leave(to);
        });
      })(buttons[i]);
    }
    var go = host.querySelector("section .edd-btn-primary");
    if (go) go.focus();
  }

  function post(to) {
    var form = document.createElement("form");
    form.method = "post";
    form.action = to;
    form.hidden = true;
    document.body.appendChild(form);
    form.submit();
  }

  function closest(node, selector) {
    return node instanceof Element ? node.closest(selector) : null;
  }

  document.addEventListener("click", function (event) {
    var poster = closest(event.target, "[data-gym-post]");
    if (poster) {
      event.preventDefault();
      return post(poster.getAttribute("data-gym-post"));
    }
    var mover = closest(event.target, "[data-gym-href]");
    if (mover) {
      event.preventDefault();
      var to = mover.getAttribute("data-gym-href");
      return mover.hasAttribute("data-gym-leaving") ? openLeaving(to) : leave(to);
    }
    if (closest(event.target, "[data-gym-skip]")) {
      var headings = document.querySelectorAll('h1[data-id="skip-content"]');
      for (var i = 0; i < headings.length; i++) {
        if (headings[i].offsetParent !== null) {
          headings[i].setAttribute("tabindex", "-1");
          headings[i].focus();
          break;
        }
      }
    }
  });

  /* Header: language menu (English only here) and the small-screen menu button. */
  document.addEventListener("click", function (event) {
    var menus = document.querySelectorAll(".dropdown-menu");
    var toggle = closest(event.target, ".dropdown-toggle");
    for (var i = 0; i < menus.length; i++) {
      var mine = toggle && toggle.parentNode === menus[i].parentNode;
      var open = mine && !menus[i].classList.contains("show");
      menus[i].classList.toggle("show", Boolean(open));
      if (mine) toggle.setAttribute("aria-expanded", open ? "true" : "false");
    }
    var burger = closest(event.target, ".navbar-toggler");
    if (burger) {
      var nav = document.querySelector(".navbar-collapse");
      if (nav) {
        var shown = nav.classList.toggle("show");
        nav.classList.toggle("hideMenu", !shown);
        burger.setAttribute("aria-expanded", shown ? "true" : "false");
      }
    }
  });

  /* Password fields: Show / Hide, and the live checklist under a new password. */
  function togglePassword(toggle) {
    var input = toggle.parentNode.querySelector("input");
    var icon = toggle.querySelector(".set-icon");
    if (!input) return;
    var hidden = input.getAttribute("type") === "password";
    input.setAttribute("type", hidden ? "text" : "password");
    if (icon) {
      icon.classList.toggle("ca-gov-icon-eye", !hidden);
      icon.classList.toggle("ca-gov-icon-eye-slash", hidden);
    }
    toggle.lastChild.textContent = hidden ? " Hide" : " Show";
  }

  document.addEventListener("click", function (event) {
    var toggle = closest(event.target, ".edd-password-toggle");
    if (toggle) togglePassword(toggle);
  });
  document.addEventListener("keydown", function (event) {
    var toggle = closest(event.target, ".edd-password-toggle");
    if (toggle && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      togglePassword(toggle);
    }
  });

  var RULES = {
    length: function (v) { return v.length >= 10; },
    letter: function (v) { return /[a-z]/.test(v) && /[A-Z]/.test(v); },
    number: function (v) { return /\d/.test(v); },
    sym: function (v) { return /[^A-Za-z0-9]/.test(v); }
  };
  document.addEventListener("input", function (event) {
    var input = event.target;
    if (!(input instanceof HTMLInputElement)) return;
    if (input.classList.contains("user-phone-number")) {
      var d = input.value.replace(/\D/g, "").slice(0, 10);
      input.value = d.length > 6 ? "(" + d.slice(0, 3) + ") " + d.slice(3, 6) + "-" + d.slice(6) : d.length > 3 ? "(" + d.slice(0, 3) + ") " + d.slice(3) : d;
      return;
    }
    var host = closest(input, "c-input-password");
    var rules = host ? host.querySelectorAll(".pwd-req-set [data-id]") : [];
    for (var i = 0; i < rules.length; i++) {
      var ok = RULES[rules[i].getAttribute("data-id")](input.value);
      var icon = rules[i].querySelector("i");
      rules[i].classList.toggle("valid", ok);
      rules[i].classList.toggle("invalid", !ok);
      if (icon) {
        icon.classList.remove("invisible");
        icon.classList.toggle("ca-gov-icon-check-mark", ok);
        icon.classList.toggle("ca-gov-icon-close-mark", !ok);
        icon.setAttribute("aria-label", ok ? "Pass" : "Fail");
      }
    }
  });

  /* Dropdowns (c-enhanced-dropdown): a listbox made of divs. The chosen value
     goes into the gym's hidden input so the form can post it. */
  function dropParts(node) {
    var host = closest(node, "c-enhanced-dropdown");
    if (!host) return null;
    return {
      host: host,
      box: host.querySelector(".drop"),
      combo: host.querySelector('[role="combobox"]'),
      items: host.querySelectorAll('.slds-listbox__item[data-option="drop"]'),
      value: host.querySelector('[data-gym="dropdown-value"]')
    };
  }

  function setOpen(parts, open) {
    parts.box.classList.toggle("slds-is-open", open);
    parts.combo.setAttribute("aria-expanded", open ? "true" : "false");
    if (!open) for (var i = 0; i < parts.items.length; i++) parts.items[i].classList.remove("slds-has-focus1");
  }

  function focusedIndex(parts) {
    for (var i = 0; i < parts.items.length; i++) if (parts.items[i].classList.contains("slds-has-focus1")) return i;
    for (var j = 0; j < parts.items.length; j++) if (parts.items[j].firstElementChild.getAttribute("aria-selected") === "true") return j;
    return -1;
  }

  function moveFocus(parts, index) {
    for (var i = 0; i < parts.items.length; i++) parts.items[i].classList.toggle("slds-has-focus1", i === index);
    var option = parts.items[index] && parts.items[index].firstElementChild;
    if (option) {
      parts.combo.setAttribute("aria-activedescendant", option.id);
      option.scrollIntoView({ block: "nearest" });
    }
  }

  function choose(parts, item) {
    for (var i = 0; i < parts.items.length; i++) parts.items[i].firstElementChild.setAttribute("aria-selected", parts.items[i] === item ? "true" : "false");
    parts.value.value = item.getAttribute("data-value");
    parts.combo.querySelector(".slds-truncate").textContent = item.getAttribute("data-label");
    parts.combo.classList.add("selected-option-color");
    var announcer = parts.host.querySelector('[data-id="srAnnouncer"]');
    if (announcer) announcer.textContent = item.getAttribute("data-label");
    setOpen(parts, false);
    parts.combo.focus();
    parts.value.dispatchEvent(new Event("change", { bubbles: true }));
  }

  document.addEventListener("click", function (event) {
    var parts = dropParts(event.target);
    var all = document.querySelectorAll("c-enhanced-dropdown .drop.slds-is-open");
    for (var i = 0; i < all.length; i++) if (!parts || all[i] !== parts.box) setOpen(dropParts(all[i]), false);
    if (!parts) return;
    var item = closest(event.target, '.slds-listbox__item[data-option="drop"]');
    if (item) return choose(parts, item);
    if (closest(event.target, '[role="combobox"]')) setOpen(parts, !parts.box.classList.contains("slds-is-open"));
  });

  document.addEventListener("keydown", function (event) {
    if (!closest(event.target, '[role="combobox"]')) return;
    var parts = dropParts(event.target);
    if (!parts) return;
    var open = parts.box.classList.contains("slds-is-open");
    var at = focusedIndex(parts);
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) setOpen(parts, true);
      var step = event.key === "ArrowDown" ? 1 : -1;
      moveFocus(parts, Math.max(0, Math.min(parts.items.length - 1, at + (open || at === -1 ? step : 0))));
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (open && at >= 0) choose(parts, parts.items[at]);
      else setOpen(parts, !open);
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(parts, false);
    }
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
