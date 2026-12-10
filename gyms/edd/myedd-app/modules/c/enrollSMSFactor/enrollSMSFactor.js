import { LightningElement, api } from "lwc";
import labels from "c/labels";
import { openSitePage } from "c/nav";
import { enrollSMS, isGuestUser } from "c/api";

const NOT_SENT = ["sms_not_requested", "updation_failed", "wait_30sec"];

/** The phone number step of login verification setup, for a text or for a call. */
export default class EnrollSMSFactor extends LightningElement {
  @api isCallFactor;
  @api isSmsFactor;
  @api userId;
  @api makeAnotherCall = false;
  @api decodedPhoneNumber;
  @api calloutalone = false;
  @api hashEmail;
  @api languageChosen;
  @api isModalActive = false;

  label = {
    enroll_setup_header: labels.Enroll_Set_Up_Text_Verification,
    enroll_setup_body: labels.Enroll_page_body_msg,
    required: labels.Register_Reqiured,
    Enroll_voice_call_button: labels.Enroll_voice_call_button,
    verification_text_button: labels.Enroll_text_button,
    verification_option: labels.enroll_verification_option,
    Enroll_voice_body_msg: labels.Enroll_voice_body_msg,
    Enroll_Set_Up_By_Voice_Call: labels.Enroll_Set_Up_By_Voice_Call,
    Enter_Valid_Phone_Number: labels.Enter_Valid_Phone_Number,
    Enter_Phone_Number: labels.Enter_Phone_Number,
    Phone_Number: labels.Phone_Number,
  };
  textButtonIcon = "ca-gov-icon-chat edd-icon";
  textButtonIconCall = "ca-gov-icon-phone edd-icon";
  showSpinner = false;
  showTemplate = true;
  phone = "";
  callFactorId;
  phoneWithHyphen = "";
  preValue = "";
  alertText;
  runOnce = true;
  btn;
  enterKeyHandler;
  enrollmentFailed = "#enrolledFailed";
  urlString;
  profileScreen = false;
  storeCookieToken;
  skipLinkTriggered;
  phoneNumHasError = false;
  mfaToken;

  get showSms() {
    return this.showTemplate && this.isSmsFactor;
  }
  get showCall() {
    return this.showTemplate && this.isCallFactor;
  }
  get showOtherOption() {
    return this.showTemplate && !this.makeAnotherCall;
  }

  connectedCallback() {
    this.urlString = location.href;
    const params = new URL(location.href).searchParams;
    this.mfaToken = params.get("token");
    const email = window.sessionStorage.getItem(this.hashEmail);
    this.storeCookieToken = window.sessionStorage.getItem(email);
    if (params.get("navToProfile") === "true") this.profileScreen = true;
  }

  renderedCallback() {
    if (!this.runOnce) return;
    this.runOnce = false;
    this.btn = this.template.querySelector("button[data-type=submit]");
    const field = this.template.querySelector("input");
    if (field != null) field.focus();
    this.enterKeyHandler = this.handleEnterKey.bind(this);
    document.addEventListener("keyup", this.enterKeyHandler);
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

  showError(message) {
    this.template.querySelector(".edd-input").classList.add("edd-input-error");
    this.template.querySelector(".phone-field-error").classList.remove("d-none");
    this.alertText = message;
    this.phoneNumHasError = true;
  }

  hideError() {
    this.template.querySelector(".edd-input").classList.remove("edd-input-error");
    this.template.querySelector(".phone-field-error").classList.add("d-none");
    this.phoneNumHasError = false;
  }

  @api
  focusInput() {
    this.template.querySelector(".edd-input")?.focus();
  }

  focusOnFirstErrorField() {
    const field = this.template.querySelector(".edd-input");
    if (this.phoneNumHasError && field) {
      field.scrollIntoView({ behavior: "smooth", block: "center" });
      field.focus();
    }
  }

  navigateToAuthentication() {
    const params = new URL(location.href).searchParams;
    const fromProfile = params.get("navToProfile");
    let url = "/s/securityquestion?language=" + this.languageChosen + "&show=auth&userEmail=" + this.hashEmail;
    if (this.profileScreen) url += "&navToProfile=true&oldFactorEnrolled=" + params.get("oldFactorEnrolled");
    else if (fromProfile != null && fromProfile.length > 0) url += "&navToProfile=true";
    openSitePage(url);
  }

  // The field formats itself as (510) 555-0142 while digits are typed, and holds the caret in place.
  handlePhoneChange(event) {
    this.hideError();
    const field = event.target;
    const digitsBeforeCaret = field.value.slice(0, field.selectionStart).replace(/\D/g, "").length;
    const digits = field.value.replace(/\D/g, "").slice(0, 10);
    this.phone = digits;
    this.preValue = digits;
    this.phoneWithHyphen = this.formatPhoneNumber(digits);
    field.value = this.phoneWithHyphen;
    requestAnimationFrame(() => {
      const caret = this.getPhoneCursorFromDigitCount(this.phoneWithHyphen, digitsBeforeCaret);
      field.setSelectionRange(caret, caret);
    });
  }

  getPhoneCursorFromDigitCount(text, count) {
    if (count <= 0) return 0;
    let seen = 0;
    for (let i = 0; i < text.length; i++) {
      if (/\d/.test(text[i])) seen++;
      if (seen === count) return i + 1;
    }
    return text.length;
  }

  phoneValidation() {
    const digits = this.phone.replace(/[+\-\(\)\ ]/g, "");
    if (this.phone == null || this.phone == "" || this.phone == "undefined" || digits.length === 0) {
      this.showError(this.label.Enter_Valid_Phone_Number);
      this.focusOnFirstErrorField();
      return false;
    }
    const found = digits.match(/[0-9]/g);
    if (found == null || found.length != digits.length || digits.length != 10) {
      this.showError(this.label.Enter_Phone_Number);
      this.focusOnFirstErrorField();
      return false;
    }
    this.hideError();
    return true;
  }

  // From My Profile the session is checked first; a visitor who is no longer logged in is sent to the site root.
  async stillLoggedIn() {
    const fromProfile = new URL(location.href).searchParams.get("navToProfile");
    if (fromProfile == null || fromProfile.length === 0) return true;
    if (await this.guestUserCheck()) {
      this.redirectToHomePageInactive();
      return false;
    }
    return true;
  }

  async textButtonClicked() {
    if (!(await this.stillLoggedIn())) return;
    if (this.phoneValidation()) {
      this.showSpinner = true;
      this.showTemplate = false;
      if (this.storeCookieToken == null || this.storeCookieToken.length === 0) return;
      window.sessionStorage.setItem("requestStartTime", new Date());
      enrollSMS({ userId: this.hashEmail, factorType: "sms", phoneNumber: this.phoneWithHyphen, token: this.mfaToken })
        .then((r) => {
          this.showSpinner = false;
          this.showTemplate = true;
          if (NOT_SENT.includes(r)) {
            if (r == "wait_30sec") this.smsEventDispatcher();
            else this.navigateToUnknownerror();
          } else {
            window.localStorage.setItem("factorid", r);
            window.localStorage.setItem("phone", this.phoneWithHyphen);
            this.smsEventDispatcher();
          }
        })
        .catch(() => {
          this.navigateToUnknownerror();
          this.showSpinner = false;
        });
    }
    if (this.isCallFactor) this.dispatchEvent(new CustomEvent("valid", { detail: { EnterCallCode: true } }));
  }

  smsEventDispatcher() {
    this.dispatchEvent(new CustomEvent("pendingresponse", { detail: { factorId: window.localStorage.getItem("factorid"), phoneNumber: this.phoneWithHyphen } }));
  }

  async sndVoiceClicked() {
    if (!(await this.stillLoggedIn())) return;
    const digits = this.preValue.replace(/[+\-\(\)\ ]/g, "");
    const found = digits.match(/[0-9]/g);
    if (this.preValue == null || this.preValue == "" || this.preValue == "undefined" || digits.length === 0) {
      this.showSpinner = false;
      this.showTemplate = true;
      this.showError(this.label.Enter_Valid_Phone_Number);
    } else if (found == null || found.length != digits.length || digits.length != 10) {
      this.showSpinner = false;
      this.showTemplate = true;
      this.showError(this.label.Enter_Phone_Number);
    } else {
      this.showSpinner = true;
      this.showTemplate = false;
      this.hideErrorIfShown();
      if (this.storeCookieToken == null || this.storeCookieToken.length === 0) return;
      window.sessionStorage.setItem("requestStartTime", new Date());
      enrollSMS({ userId: this.hashEmail, factorType: "call", phoneNumber: this.phoneWithHyphen, token: this.mfaToken })
        .then((r) => {
          if (NOT_SENT.includes(r)) {
            if (r == "wait_30sec") this.eventDispatcher();
            else this.navigateToUnknownerror();
          } else {
            this.callFactorId = r;
            window.localStorage.setItem("factorid", this.callFactorId);
            window.localStorage.setItem("phone", this.phoneWithHyphen);
            this.eventDispatcher();
          }
        })
        .catch(() => {
          this.isCallFactor = true;
          this.showSpinner = false;
          this.navigateToUnknownerror();
        });
    }
    this.focusOnFirstErrorField();
  }

  // The form is already off screen when the call goes out, so there is no field to clear.
  hideErrorIfShown() {
    this.phoneNumHasError = false;
  }

  eventDispatcher() {
    this.dispatchEvent(new CustomEvent("valid", { detail: { EnterCallCode: true, callFactorId: this.callFactorId, userPhoneNumber: this.phoneWithHyphen } }));
  }

  navigateToUnknownerror() {
    window.localStorage.setItem("enrollMfa", this.urlString);
    openSitePage("/s/unknown-error?language=" + this.languageChosen + this.enrollmentFailed);
  }

  @api
  focusHeader() {
    this.template.querySelector("c-message").focusHeader();
    this.skipLinkTriggered = true;
  }

  guestUserCheck() {
    this.showSpinner = true;
    return isGuestUser()
      .then((guest) => {
        this.showSpinner = false;
        return guest;
      })
      .catch(() => {
        this.showSpinner = false;
        throw "error";
      });
  }

  redirectToHomePageInactive() {
    openSitePage("/s/");
  }

  formatPhoneNumber(value) {
    const digits = value.replace(/\D/g, "");
    let out = "";
    if (digits.length > 0) out = "(" + digits.substring(0, 3);
    if (digits.length >= 4) out += ") " + digits.substring(3, 6);
    if (digits.length >= 7) out += "-" + digits.substring(6, 10);
    return out;
  }
}
