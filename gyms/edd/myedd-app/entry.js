// Boot the myEDD client app. Synthetic shadow first (the live site uses it, which
// is what produces the [c-name_name] scope attributes in the DOM), then mount the
// root component the host page named in window.__MYEDD.root.
import "@lwc/synthetic-shadow";
import { createElement } from "lwc";
import ScpLogin from "c/scpLogin";

const ROOTS = {
  "c-scp-login": ScpLogin,
};

function boot() {
  const cfg = window.__MYEDD || {};
  const tag = cfg.root || "c-scp-login";
  const Ctor = ROOTS[tag];
  if (!Ctor) throw new Error("unknown myedd root " + tag);
  const el = createElement(tag, { is: Ctor });
  const mount = document.getElementById("app") || document.body;
  mount.appendChild(el);
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
else boot();
