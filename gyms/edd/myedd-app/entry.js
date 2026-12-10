// Boot the myEDD client app. Synthetic shadow first (the live site uses it, which
// is what produces the [c-name_name] scope attributes in the DOM), then mount the
// root component the host page named in window.__MYEDD.root.
import "@lwc/synthetic-shadow";
import { createElement } from "lwc";
import ScpLogin from "c/scpLogin";
import Registration from "c/registration";
import MfaChallenge from "c/mfaChallenge";
import UnknownError from "c/unknownError";
import AccountLockedOut from "c/accountLockedOut";
import ScpSessionTimeout from "c/scpSessionTimeout";
import SecurityQuestion from "c/securityQuestion";
import EnrollMFA from "c/enrollMFA";

const ROOTS = {
  "c-scp-login": ScpLogin,
  "c-registration": Registration,
  "c-mfa-challenge": MfaChallenge,
  "c-unknown-error": UnknownError,
  "c-account-locked-out": AccountLockedOut,
  "c-scp-session-timeout": ScpSessionTimeout,
  "c-security-question": SecurityQuestion,
  "c-enroll-m-f-a": EnrollMFA,
};

function boot() {
  const cfg = window.__MYEDD || {};
  const tag = cfg.root || "c-scp-login";
  const Ctor = ROOTS[tag];
  if (!Ctor) throw new Error("unknown myedd root " + tag);
  const el = createElement(tag, { is: Ctor });
  // The site builder marks the component it places; the live root carries both.
  el.setAttribute("data-data-rendering-service-uid", "40");
  el.setAttribute("data-aura-rendered-by", "360:0");
  // The Experience Cloud shell holds the root in its inner content widget.
  const mount = document.querySelector('#CustomerPortalTemplate [data-region-name="1"] > .ui-widget') || document.body;
  mount.appendChild(el);
  // The saved live "Check Your Email" page (registration opened with "#success") has
  // an empty style on the section row; the saved form page has the two limits the
  // shell is served with. Why the live site differs between the two is not known.
  if (tag === "c-registration" && (window.location.hash || "").replace(/^#/, "").split("&")[0] === "success") {
    const row = document.querySelector("#CustomerPortalTemplate .cb-section_row");
    if (row) row.setAttribute("style", "");
  }
  // On the live site My Profile holds the "Change Security Question" form and takes
  // the visitor back when it saves. Until My Profile is a Lightning page here, the
  // form stands alone, and this does the going back.
  if (tag === "c-security-question") {
    el.addEventListener("change", (event) => {
      if (event.detail && event.detail.update) window.location.assign("/myedd/s/scpprofile?language=" + (cfg.language || "en_US"));
    });
  }
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
else boot();
