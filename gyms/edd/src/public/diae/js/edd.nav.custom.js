/*
 * Stand-in for the live edd.nav.custom.js, written for the gym.
 *
 * Links to pages outside SDI Online carry class "NavigationURL" and the
 * address in data-id. They open the "Confirm Navigation" dialog; "Continue"
 * opens the address in a new tab. In the gym every outside address leads to
 * one local page that says the site is not part of the simulation.
 */
(function ($) {
  var pending = null;
  var local = function (url) { return "/static/info/not-simulated?to=" + encodeURIComponent(url); };

  window.EddNavigation = {
    ask: function (url) {
      pending = url;
      $("#navigationModal").modal("show");
    },
    help: function (url) {
      window.open(local(url), "EDDHelp", "width=800,height=600,scrollbars=yes,resizable=yes");
    },
  };

  $(function () {
    $(document).on("click", "a.NavigationURL", function () {
      pending = $(this).attr("data-id");
    });
    $("#btnNavigateContinue").on("click", function () {
      $("#navigationModal").modal("hide");
      if (pending) window.open(local(pending), "_blank");
      pending = null;
    });
    $("#btnSessionContinue").on("click", function () { ContinueSession(); });
    $("#btnSessionLogOut").on("click", function () { LogoutSession(); });
  });
})(jQuery);
