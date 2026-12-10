import { LightningElement } from "lwc";
import labels from "c/labels";
import { openSitePage } from "c/nav";

/** "Session Timeout": where an idle session ends up. */
export default class ScpSessionTimeout extends LightningElement {
  languageChosen;
  label = {
    Session_Timeout: labels.Session_Timeout,
    Session_Timeout_Content: labels.Session_Timeout_Content,
    Back_To_Login: labels.Back_To_Login,
  };

  connectedCallback() {
    const language = new URL(location.href).searchParams.get("language");
    this.languageChosen = language != null && language.length > 0 ? language : "en_US";
  }

  renderedCallback() {
    const header = this.template.querySelector(".comp-header");
    if (header != null) document.title = header.innerHTML;
  }

  handleSessionTimeout() {
    openSitePage("/s/scplogin?language=" + this.languageChosen);
  }

  handleSkipLink() {
    const header = this.template.querySelector('h1[data-id="skip-content"]');
    if (header === null) return;
    this.template.querySelector(".main-content").scrollIntoView({ behavior: "smooth" });
    header.focus();
  }
}
