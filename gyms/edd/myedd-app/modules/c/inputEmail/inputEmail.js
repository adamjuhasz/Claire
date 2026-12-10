import { LightningElement, api } from "lwc";
import labels from "c/labels";
import { getEmailDomain } from "c/api";

const LEADING_SPACE_LANGUAGES = ["en_US", "es", "vi", "hy"];
const EMAIL_FORMAT = /^[0-9a-zA-Z!#$%&*+/=?^_{|}-]+(?:\.[0-9a-zA-Z!#$%&*+/=?^_{|}-]+)*@[0-9a-zA-Z]+(?:-[0-9a-zA-Z]+)*(?:\.[0-9a-zA-Z]+)+$/;

const blank = (v) => v == null || v === "" || v === "undefined";
const urlParam = (name) => new URL(window.location.href).searchParams.get(name);

export default class InputEmail extends LightningElement {
  @api value;
  @api required;
  @api confirmvalue;
  @api id;
  @api placeholder;
  @api name;
  @api label;
  @api alertText;
  @api emailFieldvalue;
  @api emailError = false;
  @api emailValidate = false;
  @api languageSelected;
  @api exclude = false;
  @api maxLength;
  @api emailHasError = false;

  showBoldError = false;
  emailErrorTxt;
  spanishText = "La";
  showLA = false;
  currentLanguage;
  showTA = false;
  blockedDomains = [];
  labels = labels;

  get spanishLead() {
    // The live text ends in a non-breaking space (U+00A0).
    return this.spanishText + "\xa0";
  }
  get alertTextLead() {
    return (this.alertText || "") + " ";
  }
  get boldTail() {
    return (this.emailErrorTxt || "") + this.labels.Dot_Change;
  }

  connectedCallback() {
    if (!this.exclude) this.handleInit();
  }

  handleChange(e) {
    this.template.querySelector(".edd-alert-text").classList.add("d-none");
    this.value = e.target.value;
    this.emailErrorTxt = this.labels.Email;
    this.dispatchEvent(new CustomEvent("change", { detail: { name: this.name, value: e.target.value } }));
    this.showLA = false;
  }

  /** The list of email domains the site will not accept. */
  handleInit() {
    getEmailDomain()
      .then((rows) => {
        this.blockedDomains = rows || [];
      })
      .catch(() => {});
  }

  @api
  showError(text) {
    this.emailHasError = true;
    const language = urlParam("language");
    if (language != null && language.length > 0 && language !== "undefined") this.currentLanguage = language;
    this.template.querySelector(".edd-input").classList.add("edd-input-error");
    this.template.querySelector(".edd-alert-text").classList.remove("d-none");
    this.alertText = LEADING_SPACE_LANGUAGES.includes(this.currentLanguage) ? " " + text : text;
  }

  @api
  hideError() {
    this.alertText = null;
    this.emailHasError = false;
    this.template.querySelector(".edd-input").classList.remove("edd-input-error");
    this.template.querySelector(".edd-alert-text").classList.add("d-none");
  }

  @api
  get hasError() {
    return this.emailHasError;
  }

  @api
  validateConfirmEmail() {
    if (blank(this.value)) this.showError(this.labels.Confirm_Email_Validation);
    else this.hideError();
  }

  @api
  validateEmail() {
    this.showBoldError = false;
    if (blank(this.value)) {
      this.showError(this.labels.Invalid_Email_Error_Note);
      return false;
    }
    this.hideError();
    return this.spaceCheck();
  }

  spaceCheck() {
    this.showBoldError = false;
    if (/\s/.test(this.value)) {
      this.showError(this.labels.Email_Space_Validation);
      return false;
    }
    this.hideError();
    return this.diacriticalMarksAccentsFormat();
  }

  diacriticalMarksAccentsFormat() {
    this.showBoldError = false;
    const local = this.value.substring(0, this.value.indexOf("@"));
    if (!/(['~`]|[À-ž])/.test(local)) {
      this.hideError();
      return this.emailFormat();
    }
    this.showError(this.labels.Email_Address_Validation);
    return undefined;
  }

  emailFormat() {
    this.showBoldError = false;
    if (EMAIL_FORMAT.test(this.value)) return this.emailLength();
    this.showError(this.labels.Invalid_Email_Error_Note);
    return false;
  }

  emailLength() {
    const language = urlParam("language");
    if (this.value.length > 80) {
      this.showLA = language === "es";
      this.showTA = language === "tl";
      this.showBoldError = true;
      if (language === "hy") this.emailErrorTxt = this.emailErrorTxt.toLowerCase() + "ը";
      if (this.showLA || this.showTA) this.emailErrorTxt = this.emailErrorTxt.toLowerCase();
      this.showError(this.labels.Email_Length_Validation);
      return false;
    }
    this.showLA = false;
    this.showBoldError = false;
    return this.domainValidate();
  }

  @api
  domainValidate() {
    this.showBoldError = false;
    const domain = this.value.substring(this.value.lastIndexOf("@") + 1).toLowerCase();
    const blocked = this.blockedDomains.some((row) => String(row.Email_Domains__c).toLowerCase() === domain);
    if (!blocked) return true;
    this.showError(this.name === "email-change" ? this.labels.Validate_Email_Address : this.labels.Invalid_Email_Error_Note);
    return false;
  }

  @api
  validateLoginEmail() {
    this.showBoldError = false;
    if (blank(this.value)) {
      this.showError(this.labels.Email_Required);
      return false;
    }
    this.hideError();
    return true;
  }

  @api
  focusInput() {
    this.template.querySelector("input").focus();
  }
}
