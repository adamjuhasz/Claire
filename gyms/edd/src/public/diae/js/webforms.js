/*
 * Stand-in for the scripts ASP.NET serves from WebResource.axd on the live
 * page: focus on load, and the two window helpers the page markup calls.
 * Written for the gym; the live files were not available.
 */
function WebForm_AutoFocus(focusId) {
  var target = document.getElementById(focusId);
  if (!target) return;
  // The live master page focuses the logo, which only sets where Tab starts.
  if (/^(input|select|textarea|a|button)$/i.test(target.tagName)) {
    try { target.focus(); } catch (e) {}
  }
}

/** Links to pages outside SDI Online ask first, through the "Confirm Navigation" dialog. */
function OpenUrlInNewWindow(url) {
  if (window.EddNavigation) window.EddNavigation.ask(url);
  return false;
}

function DisplayHelpInNewWindow(url) {
  if (window.EddNavigation) window.EddNavigation.help(url);
  return false;
}

var __eddSubmitted = false;
/** A second press of a button while the first post is on its way does nothing. */
function DisableMulticlick() {
  if (__eddSubmitted) return false;
  __eddSubmitted = true;
  window.setTimeout(function () { __eddSubmitted = false; }, 4000);
  return true;
}

/** The Show / Hide button beside an account number. */
function ToggleSecret(inputId, button) {
  var input = document.getElementById(inputId);
  if (!input) return false;
  var hidden = input.type === "password";
  input.type = hidden ? "text" : "password";
  button.value = hidden ? "Hide" : "Show";
  return false;
}
