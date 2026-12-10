import { LightningElement } from "lwc";
import labels from "c/labels";
import { openSitePage } from "c/nav";

/** "Something Went Wrong": where any page sends the visitor when a call fails in a way it has no screen for. */
export default class UnknownError extends LightningElement {
  label = {
    ForgotPassword_Failed: labels.ForgotPassword_Failed,
    Unknown_Error_Screen_Msg: labels.Unknown_Error_Screen_Msg,
    Go_Back: labels.Go_Back,
    Registration_ContactUs: labels.Registration_ContactUs,
    EDD_Contact_EDD_EN: labels.EDD_Contact_EDD_EN,
    EDD_Contact_EDD_ES: labels.EDD_Contact_EDD_ES,
  };
  languageChosen;
  status;
  enrollMfaPage = window.localStorage.getItem("enrollMfa");

  connectedCallback() {
    const language = new URL(location.href).searchParams.get("language");
    this.languageChosen = language != null && language.length > 0 ? language : "en_US";
  }

  // "Go Back" returns to login, or to the verification setup page that failed.
  redirectToHome() {
    window.localStorage.removeItem("enrollMfa");
    if (location.href.includes("enrolledFailed")) {
      const back = new URL(this.enrollMfaPage);
      back.searchParams.set("language", this.languageChosen);
      window.open(back.href, "_self");
    } else openSitePage("/s/scplogin?language=" + this.languageChosen);
  }

  handleContactUs() {
    window.open(this.languageChosen === "es" ? this.label.EDD_Contact_EDD_ES : this.label.EDD_Contact_EDD_EN, "_self");
  }

  handleSkipLink() {
    this.template.querySelector(".main-content").scrollIntoView({ behavior: "smooth" });
    const message = this.template.querySelector("c-message");
    if (message !== null) message.focusHeader();
  }
}
