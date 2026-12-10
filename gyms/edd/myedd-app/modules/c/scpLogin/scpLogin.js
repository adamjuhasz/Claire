import { LightningElement } from "lwc";
import LABELS from "c/labels";
import { dologin } from "c/api";

export default class ScpLogin extends LightningElement {
  label = LABELS;
  loginBgClass = "login-bg";
  loginleftimg = "/myedd/static/img/login-left.svg";
  whiteSwoosh = "/myedd/static/img/swoosh.svg";
  booleanFalse = false;
  booleanTrue = true;
  passwordValue = "";

  showLogin = true;
  showError = false;
  showSuccess = false;
  showAlreadyRegister = false;
  showSystemMaintenance = false;

  cardType = "error";
  cardHeader = "";
  cardBody = "";
  successHeader = "";
  successMsg = "";
  alreadyRegHeader = "";
  alreadyRegMsg = "";

  // The live component names the tab after the page heading on every render.
  renderedCallback() {
    const heading = this.template.querySelector(".comp-header");
    if (heading) document.title = heading.innerHTML;
  }

  connectedCallback() {
    const p = new URLSearchParams(window.location.search);
    const notice = p.get("notice");
    if (notice === "confirmed") {
      this.cardType = "success";
      this.successHeader = "Email Confirmed";
      this.successMsg = "Your email address is confirmed. You can now log in to myEDD.";
      this.showSuccess = true;
    } else if (notice === "already") {
      this.cardType = "warning";
      this.alreadyRegHeader = "Email Already Confirmed";
      this.alreadyRegMsg = "Your email address is already confirmed. You can log in to myEDD.";
      this.showAlreadyRegister = true;
    } else if (notice === "expired") {
      this.cardType = "warning";
      this.alreadyRegHeader = "Your Information Was Not Saved";
      this.alreadyRegMsg =
        "Your confirmation email expired. Your information was not saved. You will need to create your account again.";
      this.showAlreadyRegister = true;
    }
  }

  handleSkipLink(e) {
    e.preventDefault();
    const h1 = this.template.querySelector('h1[data-id="skip-content"]');
    const main = this.template.querySelector(".main-content, .right-section");
    if (main) main.scrollIntoView({ behavior: "smooth" });
    if (h1) h1.focus();
  }

  handleModal() {}

  handleChange(e) {
    this.showError = false;
    if (e.detail.name === "Login password") this.passwordValue = e.detail.userPassword;
  }

  async handleLogin(e) {
    if (e) e.preventDefault();
    this.showError = false;
    const emailEl = this.template.querySelector("c-input-email");
    const pwdEl = this.template.querySelector("c-input-password");
    const email = emailEl ? emailEl.value : "";
    const pwd = this.passwordValue || "";

    emailEl.validateLoginEmail();
    pwdEl.throwValidationIfFieldEmpty();
    if (!email || !pwd) return;

    let r;
    try {
      r = await dologin({ username: email, password: pwd });
    } catch (err) {
      this.showCard("error", this.label.Login_Failed_Header, this.label.Invalid_Login_Error_Note);
      return;
    }
    if (r.status === "SUCCESS") {
      window.location.assign(r.redirectUrl || "/myedd/s/scpmfachallenge");
      return;
    }
    if (r.status === "LOCKED") {
      window.location.assign("/myedd/s/scpaccountlocked");
      return;
    }
    this.showCard("error", this.label.Login_Failed_Header, this.label.Invalid_Login_Error_Note);
  }

  showCard(type, header, body) {
    this.showSuccess = false;
    this.showAlreadyRegister = false;
    this.cardType = type;
    this.cardHeader = header;
    this.cardBody = body;
    this.showError = true;
    requestAnimationFrame(() => {
      const card = this.template.querySelector('[data-id="errorCard"]');
      if (card) card.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  handleForgotPassword(e) {
    e.preventDefault();
    window.location.assign("/myedd/s/scpforgotpassword");
  }

  handleCreateAccount(e) {
    if (e) e.preventDefault();
    window.location.assign("/myedd/s/scpregistration?language=" + (new URL(window.location.href).searchParams.get("language") || "en_US"));
  }
}
