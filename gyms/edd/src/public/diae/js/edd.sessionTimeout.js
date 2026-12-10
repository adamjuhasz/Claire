/*
 * Stand-in for the live edd.sessionTimeout.js, written for the gym.
 *
 * The page calls SetupSessionTimeoutNotification(warnMs, logoutMs, logoutUrl).
 * After warnMs with no page load, the "Automatic Log Out Warning" dialog
 * opens. "Continue" asks the server to keep the session and starts the clock
 * again. "Log Out", or reaching logoutMs, goes to logoutUrl.
 */
var EddSession = { warnTimer: null, logoutTimer: null, warnMs: 0, logoutMs: 0, logoutUrl: "" };

function SetupSessionTimeoutNotification(warnMs, logoutMs, logoutUrl) {
  EddSession.warnMs = Number(warnMs);
  EddSession.logoutMs = Number(logoutMs);
  EddSession.logoutUrl = logoutUrl;
  StartSessionTimers();
}

function StartSessionTimers() {
  window.clearTimeout(EddSession.warnTimer);
  window.clearTimeout(EddSession.logoutTimer);
  if (!(EddSession.logoutMs > 0)) return;
  EddSession.warnTimer = window.setTimeout(ShowSessionTimeoutNotification, EddSession.warnMs);
  EddSession.logoutTimer = window.setTimeout(LogoutSession, EddSession.logoutMs);
}

function ShowSessionTimeoutNotification() {
  if (window.jQuery && window.jQuery.fn.modal) window.jQuery("#sessionModal").modal("show");
}

function LogoutSession() {
  window.location.href = EddSession.logoutUrl;
}

function ContinueSession() {
  var done = function () {
    if (window.jQuery && window.jQuery.fn.modal) window.jQuery("#sessionModal").modal("hide");
    StartSessionTimers();
  };
  try {
    var request = new XMLHttpRequest();
    request.open("GET", "/DIAE/Pages/Public/KeepSessionAlive.aspx", true);
    request.onloadend = done;
    request.send();
  } catch (e) {
    done();
  }
}
