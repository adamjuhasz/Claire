import { LightningElement, api } from "lwc";
import labels from "c/labels";

/** The code entry form: heading, where the code went, the field, Submit, and the "send again" links. */
export default class Passcode extends LightningElement {
  @api factorId;
  @api stateToken;
  @api title;
  @api bodyMsg;
  @api subBodyMsg;
  @api label;
  @api name;
  @api type;
  @api required;
  @api id;
  @api btnName;
  @api btnType;
  @api btnLabel;
  @api btnIcons;
  @api factorType;
  @api anchorContent;
  @api anchorContentTwo;
  @api anchorLabel;
  @api failedHeader;
  @api failedMsg;
  @api cardType;
  @api userId;
  @api showCard = false;
  @api appendtxt;
  @api decodedPhoneNumber;
  @api showPlainBodyMsg = false;
  @api isModalActive = false;

  alertText;
  passcode;
  fieldRequired = labels.Register_Reqiured;
  labels = {
    Enter_Your_Verification_Code: labels.Enter_Your_Verification_Code,
    Register_Reqiured: labels.Register_Reqiured,
    Authentication_Factor_Resend_Code_Email: labels.Authentication_Factor_Resend_Code_Email,
    Verify_Page_call_again: labels.Verify_Page_call_again,
    Verify_page_link_call_diff_phone_number: labels.Verify_page_link_call_diff_phone_number,
  };
  runOnce = true;
  btn;
  enterKeyHandler;
  skipLinkTriggered;
  hasError = false;
  booleanTrue = true;

  @api
  resetValues() {
    this.template.querySelector(".validate").value = "";
    this.passcode = "";
  }

  handleChange(event) {
    this.passcode = event.target.value;
    this.hideError();
  }

  showError() {
    this.template.querySelector(".edd-input").classList.add("edd-input-error");
    this.template.querySelector(".verificationcode-error").classList.remove("d-none");
    this.alertText = this.labels.Enter_Your_Verification_Code;
    this.hasError = true;
  }

  hideError() {
    this.template.querySelector(".edd-input").classList.remove("edd-input-error");
    this.template.querySelector(".verificationcode-error").classList.add("d-none");
    this.hasError = false;
  }

  isInputValid() {
    let valid = true;
    this.template.querySelectorAll(".validate").forEach((field) => {
      if (!field.checkValidity()) {
        field.reportValidity();
        valid = false;
      }
    });
    return valid;
  }

  ifAnchorClicked() {
    this.skipLinkTriggered = true;
    this.dispatchEvent(new CustomEvent("resendnewcode", { detail: { stateToken: this.stateToken, factorId: this.factorId, factortype: this.factorType } }));
    if (this.anchorContent == this.labels.Verify_Page_call_again) {
      this.dispatchEvent(new CustomEvent("callagain", { detail: { callagain: true, userDecodedPhoneNumber: this.decodedPhoneNumber } }));
    }
  }

  ifAnchortwoClicked() {
    this.skipLinkTriggered = true;
    if (this.anchorContentTwo == this.labels.Authentication_Factor_Resend_Code_Email) {
      this.dispatchEvent(new CustomEvent("resendnewcode", { detail: { stateToken: this.stateToken, factorId: this.factorId, factortype: this.factorType } }));
    }
    if (this.anchorContentTwo == this.labels.Verify_page_link_call_diff_phone_number) {
      this.dispatchEvent(new CustomEvent("callwithanothernumber", { detail: { callwithanothernumber: true } }));
    }
    if (this.factorType == "sms") {
      this.dispatchEvent(new CustomEvent("redirecttoprevious", { detail: { factortype: this.factorType } }));
    }
  }

  handleSubmit() {
    const code = this.passcode;
    if (code != null && code != "" && code.length !== 0 && Number.isInteger(Number.parseInt(code))) {
      if (this.isInputValid()) {
        const details = new CustomEvent("factordetails", {
          detail: { factorId: this.factorId, passcode: this.passcode, stateToken: this.stateToken, factorType: this.factorType },
        });
        if (this.passcode) this.eventDispatch();
        this.dispatchEvent(details);
      }
    } else this.showError();
    this.focusOnFirstInputError();
  }

  focusOnFirstInputError() {
    const field = this.template.querySelector(".edd-input");
    if (this.hasError && field) {
      field.scrollIntoView({ behavior: "smooth", block: "center" });
      field.focus();
    }
  }

  // Letters never stay in the field: anything that is not a digit is dropped as it is typed.
  preventAlphabets(event) {
    event.target.value = event.target.value.replace(/\D/g, "");
  }

  eventDispatch() {
    this.dispatchEvent(new CustomEvent("submitcode", { detail: { factortype: this.factorType, UserPassCode: this.passcode } }));
  }

  renderedCallback() {
    const header = this.template.querySelector(".comp-header");
    if (header != null) document.title = header.innerHTML;
    if (this.runOnce) {
      this.runOnce = false;
      this.btn = this.template.querySelector("button[data-type=submit]");
      const field = this.template.querySelector("input");
      if (field != null) field.focus();
      this.enterKeyHandler = this.handleEnterKey.bind(this);
      document.addEventListener("keyup", this.enterKeyHandler);
    }
  }

  handleEnterKey(event) {
    if ((event.keyCode === 13 || event.key === "Enter") && this.btn != null) {
      if (window.sessionStorage.getItem("isModalPopup") === "true") {
        window.sessionStorage.setItem("isModalPopup", false);
        return;
      }
      if (this.skipLinkTriggered) this.skipLinkTriggered = false;
      else this.btn.click();
    }
  }

  disconnectedCallback() {
    document.removeEventListener("keyup", this.enterKeyHandler);
  }

  @api
  focusHeader() {
    const header = this.template.querySelector('h1[data-id="skip-content"]');
    if (header !== null) {
      header.focus();
      this.skipLinkTriggered = true;
    }
  }
}
