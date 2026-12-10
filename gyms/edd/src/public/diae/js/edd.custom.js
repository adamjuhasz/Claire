/*
 * Stand-in for the live edd.custom.js, written for the gym.
 *
 * Enter in a text box presses the page's main button, so it never falls on
 * "Back" or "Cancel", the first button in the page.
 */
(function ($) {
  $(function () {
    $("#form").on("keydown", "input[type=text], input[type=password], input[type=tel], input[type=email]", function (event) {
      if (event.which !== 13) return;
      var main = $("#main_cmdSearch, #main_cmdNext, #main_cmdSubmit, #main_cmdSave").filter(":visible").first();
      if (main.length) {
        event.preventDefault();
        main.trigger("click");
      }
    });
  });
})(jQuery);
