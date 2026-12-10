import { LightningElement } from "lwc";
import labels from "c/labels";
import { openSitePage, urlParam, hashState } from "c/nav";
import { loadStyle, resourceUrl } from "lightning/platformResourceLoader";
import {
  byPassGmailValidation,
  decodeEmail,
  encodeEmail,
  getSupportedLanguageList,
  getUniqueName,
  oktaUserCreation,
  sendEmailToControllerResend,
} from "c/api";

const blank = (v) => v == null || v === "";
/** Text from outside the page, made safe to put into a label that is shown as markup. */
const asText = (v) => String(v).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

/**
 * Create Your Account, and the Check Your Email screen that follows it. Both
 * are this one page: after the account is made the page reloads with
 * "#success" on its address and shows the second screen instead of the form.
 */
export default class Registration extends LightningElement {
  userEmail;
  emailAlertText;
  emailField = [];
  confirmEmailField = [];
  showRegistrationComponent = true;
  passwordTrue = true;
  passwordFalse = false;
  passwordField = [];
  confirmPasswordField = [];
  showLoader = false;
  gmailError = false;
  registrationSuccessful = false;
  registrationFailed = false;
  alertText;
  termsAndConditions = false;
  languageValue;
  localeValue;
  requiredField = true;
  successMessageWithEmail;
  languageChosen;
  runOnce = true;
  bypassValidation;
  languageSpanish = false;
  maxLength = 128;
  label = {
    email: labels.Email,
    confirmEmail: labels.Registration_Confirm_Email,
    password: labels.Password,
    confirmPassword: labels.Registration_Confirm_Password,
    languagePreference: labels.Registration_Written_Language_Preference,
    agreement: labels.Registration_Agreement,
    submit: labels.Registration_Submit,
    registerAccount: labels.Registration_Register_your_acc,
    enterInformation: labels.Registration_Enter_your_information,
    required: labels.Register_Reqiured,
    Gmail_Validation: labels.Gmail_Validation,
    languagePreferenceValidation: labels.Language_Preference,
    termsandconditionsValidation: labels.Terms_and_Conditions_Validation,
    Email_Address_Exists_in_Okta: labels.Email_Address_Exists_in_Okta,
    Email_Address_Exists_in_SF: labels.Email_Address_Exists_in_SF,
    Confirm_Email_Validation: labels.Confirm_Email_Validation,
    passwordNotMatch: labels.Password_does_not_match,
    passwordRequirements: labels.Registration_Password_must_meet_all_requirements,
    successCardEmail: labels.Registration_Success_Card_Email,
    successCardButton: labels.Back_To_Login,
    failureCardButton: labels.Registration_Failure_Card_Button,
    failureHeader: labels.Registration_Failed_Header,
    successHeader: labels.Registration_Page_Success_Header,
    Email_Resent: labels.Email_Resent,
    Resend_Email_Registration: labels.Resend_Email_Registration,
    Close: labels.Close,
    Dot_Change: labels.Dot_Change,
    Registration_Written_Language_Instruction: labels.Registration_Written_Language_Instruction,
    myEDDMaintenance: labels.myEDDMaintenance,
    myEDDMaintenance_Content: labels.myEDDMaintenance_Content,
  };
  messages = { successMessage: labels.registration_success_card, failureMessage: labels.registration_failure_card };
  cardType;
  userEmailAddress;
  isModalActive = false;
  showAgreement = false;
  showLanguageOption = false;
  selectedLanguage;
  selectedLanguageLabel;
  supportedLanguage = [];
  supportedLanguageData = new Map();
  skipLinkTriggered;
  validationsCompleted = false;
  loadDropdown = false;
  showSystemMaintenance = false;
  scrollingToCard = false;
  checkboxAriaLabel;
  showModalPopup = false;
  content = "You are about to leave myEDD. Your changes will not be saved.";
  navigate;

  get modalHeader() {
    return this.label.Email_Resent;
  }
  get modalBodyMsg() {
    return this.label.Resend_Email_Registration;
  }
  get enterInformationText() {
    // The live text ends in a non-breaking space (U+00A0).
    return this.label.enterInformation + "\xa0";
  }

  field(which) {
    return this.template.querySelector(`[data-comp=${which}]`);
  }

  /** The written languages on offer; the one in the address starts out chosen. */
  loadSupportedLanguages() {
    getSupportedLanguageList()
      .then((rows) => {
        if (!rows) return;
        for (const row of rows) {
          this.supportedLanguage = [...this.supportedLanguage, { label: row.Language_Name__c, value: row.Language_Code__c }];
          this.supportedLanguageData.set(row.Language_Code__c, row);
        }
        this.selectedLanguage = urlParam("language");
        this.selectedLanguageLabel = this.supportedLanguage.find((o) => o.value === this.selectedLanguage)?.label || "";
      })
      .catch(() => {});
  }

  handleLanguageChange(e) {
    this.selectedLanguage = e.detail.value;
  }

  modelPopupClicked() {
    this.showModalPopup = false;
    this.isModalActive = true;
    window.sessionStorage.setItem("isModalPopup", true);
  }

  connectedCallback() {
    const language = urlParam("language");
    this.languageChosen = language != null && language.length > 0 ? language : "en_US";
    if (language === "es") this.languageSpanish = true;
    this.checkboxAriaLabel = this.handleCheckboxLabel();
    this.showAgreement = false;
    this.showLanguageOption = false;
    this.loadSupportedLanguages();

    // After a successful sign-up the address carries the new account's email, encoded.
    const encoded = urlParam("userEmail");
    if (encoded != null) {
      decodeEmail({ encodedUserEmail: `${encodeURIComponent(encoded)}`, compName: "registration.js" })
        .then((email) => {
          if (email == null) return;
          // The email comes from the page's address, which anyone can write. The label is shown as markup, so the email goes in as text.
          this.successMessageWithEmail = this.messages.successMessage.replace("#", () => asText(email));
          this.registrationSuccessful = true;
          this.userEmailAddress = email;
        })
        .catch(() => {
          this.cardType = "error";
        });
    }
    this.handleGmailValidationByPass();
    this.handleScreens();
    this._handler = this.handleBackRefresh.bind(this);
    window.addEventListener("hashchange", this._handler);
    this.loadDropdown = true;
  }

  disconnectedCallback() {
    window.removeEventListener("hashchange", this._handler);
  }

  handleBackRefresh() {
    this.handleScreens();
  }

  handleGmailValidationByPass() {
    byPassGmailValidation()
      .then((row) => {
        this.bypassValidation = row.Bypass_Gmail_Validation__c;
      })
      .catch(() => {});
  }

  renderedCallback() {
    // The tab is named after the page heading on every render.
    const heading = this.template.querySelector(".comp-header");
    if (heading != null) document.title = heading.innerHTML;
    if (!this.runOnce) return;
    this.runOnce = false;
    const submit = this.template.querySelector('button[type="submit"]');
    const email = this.field("email-input");
    if (email != null) email.focusInput();
    // Enter anywhere on the page submits the form.
    document.addEventListener("keyup", (e) => {
      if ((e.keyCode === 13 || e.key === "Enter") && submit != null) {
        if (window.sessionStorage.getItem("isModalPopup") === "true") {
          window.sessionStorage.setItem("isModalPopup", false);
          return;
        }
        if (this.skipLinkTriggered) this.skipLinkTriggered = false;
        else submit.click();
      }
    });
    Promise.all([loadStyle(this, resourceUrl.dropdown_ovrrides)]).catch(() => {});
  }

  handleEmailChange(e) {
    this.emailField = { email: e.detail.value, name: e.detail.name };
    this.userEmail = this.emailField.email;
  }
  handleConfirmEmailChange(e) {
    this.confirmEmailField = { email: e.detail.value, name: e.detail.name };
  }
  handlePasswordChange(e) {
    this.passwordField = { name: e.detail.name, passwordField: e.detail.passwordField, value: e.detail.userPassword };
  }
  handleConfirmPasswordChange(e) {
    this.confirmPasswordField = { name: e.detail.name, passwordField: e.detail.passwordField, value: e.detail.userPassword };
  }

  checkboxChange() {
    const note = this.template.querySelector(".terms-conditions");
    if (this.template.querySelector(".edd-checkbox__input").checked) {
      note.classList.add("d-none");
      this.termsAndConditions = true;
    } else {
      note.classList.remove("d-none");
      this.alertText = "" + this.label.termsandconditionsValidation;
      this.termsAndConditions = false;
    }
  }

  handleCheckboxKeydown(e) {
    if (e.key !== " " && e.code !== "Space" && e.key !== "Enter") return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.checked = !e.currentTarget.checked;
    this.checkboxChange();
  }

  /**
   * Check every field, show each field's own message, then ask the server
   * whether the email is free. The account is made only when all of it passes.
   */
  validateInputFields() {
    const email = this.field("email-input");
    const confirmEmail = this.field("confirm-email-input");
    const password = this.field("password-input");
    const confirmPassword = this.field("confirm-password-input");
    const typed = this.passwordField.value;
    const retyped = this.confirmPasswordField.value;
    const mismatch = blank(retyped) || typed !== retyped;
    let passwordsOk = false;

    const emailOk = email.validateEmail();
    this.validationsCompleted = !emailOk;
    confirmEmail.validateConfirmEmail();
    if (this.emailField.email !== this.confirmEmailField.email) confirmEmail.showError(this.label.Confirm_Email_Validation);

    password.throwValidationIfFieldEmpty();
    const charactersOk = password.checkPasswordSpecialCharacter();
    confirmPassword.throwValidationIfFieldEmpty();

    if (password.passwordResult() == true) {
      if (mismatch) confirmPassword.showError(this.label.passwordNotMatch);
      else {
        confirmPassword.hideError();
        passwordsOk = true;
      }
    } else if (!blank(typed)) {
      password.showError(this.label.passwordRequirements);
      if (mismatch) confirmPassword.showError(this.label.passwordNotMatch);
      else confirmPassword.hideError();
    } else if (!blank(retyped)) {
      if (typed !== retyped) confirmPassword.showError(this.label.passwordNotMatch);
    } else confirmPassword.showError(this.label.passwordNotMatch);

    if (emailOk != true) return;

    const address = this.emailField.email;
    this.domain = address.substring(address.lastIndexOf("@") + 1);
    const proceed = () => {
      this.gmailError = true;
      if (address === this.confirmEmailField.email) {
        confirmEmail.hideError();
        if (passwordsOk && charactersOk) {
          this.validationsCompleted = true;
          this.creatingUserInOkta();
        }
      }
    };
    const taken = () => {
      email.showError(this.label.Email_Address_Exists_in_SF);
      this.gmailError = false;
      this.showLoader = false;
      this.validationsCompleted = true;
      this.focusOnFirstError();
    };

    getUniqueName({ searchKey: address, pageName: "scpregistration" }).then((exists) => {
      if (exists == true) return taken();
      if (this.domain != "gmail.com" || this.bypassValidation) {
        proceed();
        this.validationsCompleted = true;
        this.focusOnFirstError();
        return undefined;
      }
      // Gmail ignores dots and "+tags", so two spellings can be one mailbox.
      const local = address.substring(0, address.indexOf("@"));
      const mailbox = local.replace(/[,+.]/g, "");
      if (local.match(/[^.0-9A-Za-z!#$%&*/=?^_{|}-]/g) || local.split("").filter((ch) => ch == ".").length > 2) {
        this.gmailError = false;
        this.showLoader = false;
        email.showError(this.label.Gmail_Validation);
        this.validationsCompleted = true;
        this.focusOnFirstError();
        return undefined;
      }
      return getUniqueName({ searchKey: mailbox }).then((sameMailbox) => (sameMailbox == true ? taken() : proceed()));
    });
  }

  resetSelectedValues() {
    this.showAgreement = true;
    this.showLanguageOption = true;
    this.termsAndConditions = false;
  }

  creatingUserInOkta() {
    const chosen = this.selectedLanguage != null ? this.supportedLanguageData.get(this.selectedLanguage) : null;
    if (chosen != null) {
      this.languageValue = chosen.Preferred_Language__c;
      this.localeValue = chosen.Locale__c;
      this.languageChosen = chosen.Language_Code__c;
    } else {
      this.languageValue = "en-US";
      this.localeValue = "en_US";
      this.languageChosen = "en_US";
    }
    if (!this.selectedLanguage || this.termsAndConditions !== true) return;

    this.showLoader = true;
    const failed = () => {
      this.showLoader = false;
      openSitePage("/s/scpregistration?language=" + this.languageChosen + "#failed");
    };
    oktaUserCreation({ email: this.emailField.email, password: this.passwordField.value, language: this.languageValue, locale: this.localeValue })
      .then((result) => {
        if (result == "Created") {
          encodeEmail({ userEmail: this.emailField.email })
            .then((encoded) => openSitePage("/s/scpregistration?language=" + this.languageChosen + "&userEmail=" + encoded + "#success"))
            .catch(() => {});
        } else if (result == "User_exist_in_okta") {
          this.showLoader = false;
          this.field("email-input").showError(this.label.Email_Address_Exists_in_Okta);
          this.showRegistrationComponent = true;
        } else if (result == "Failed" || result == "CISIL Error") failed();
        else if (result === "IN_MAINTENANCE_MODE") {
          this.showLoader = false;
          this.cardType = "error";
          this.showSystemMaintenance = true;
        }
        this.focusOnFirstError();
      })
      .catch(failed);
  }

  /** Which screen to show follows the address hash: none, "success" or "failed". */
  handleScreens() {
    this.showAgreement = false;
    this.showLanguageOption = false;
    const state = hashState();
    if (state == "success") this.showRegistrationComponent = false;
    else if (state == "failed") {
      this.registrationFailed = true;
      this.showRegistrationComponent = false;
      this.registrationSuccessful = false;
    } else if (window.location.hash.length == 0) {
      this.showRegistrationComponent = true;
      this.registrationSuccessful = false;
      this.registrationFailed = false;
    }
    this.showLoader = false;
    this.resetSelectedValues();
  }

  handleSubmit() {
    this.validateInputFields();
    this.checkboxChange();
    this.focusOnFirstError();
  }

  focusOnFirstError() {
    if (!this.validationsCompleted) return;
    const fields = [this.field("email-input"), this.field("confirm-email-input"), this.field("password-input"), this.field("confirm-password-input")];
    let first = fields.find((f) => f?.hasError) || null;
    const checkbox = this.template.querySelector(".edd-checkbox__input");
    const note = this.template.querySelector(".terms-conditions");
    if (note && !note.classList.contains("d-none") && !first) first = checkbox;
    if (this.showSystemMaintenance && !first) {
      this.focusOnStatusCard();
      return;
    }
    if (!first) return;
    first.scrollIntoView({ behavior: "smooth", block: "center" });
    if (typeof first.focusInput === "function") first.focusInput();
    else first.focus();
  }

  focusOnStatusCard() {
    if (this.scrollingToCard) return;
    this.scrollingToCard = true;
    const card = Array.from(this.template.querySelectorAll('[data-id="systemMaintCard"]')).find((el) => el.offsetHeight > 0);
    if (!card) {
      requestAnimationFrame(() => {
        this.scrollingToCard = false;
        this.focusOnStatusCard();
      });
      return;
    }
    const top = (window.pageYOffset || document.documentElement.scrollTop) + card.getBoundingClientRect().top - 70;
    window.scrollTo({ top, behavior: "smooth" });
    this.scrollingToCard = false;
  }

  redirectToLogin() {
    openSitePage("/s/scplogin?language=" + this.languageChosen);
  }

  redirectToRegister() {
    window.history.replaceState({}, "", window.location.href.split("#")[0]);
    window.location.reload();
  }

  sendEmailAfterEvent() {
    sendEmailToControllerResend({ emailAddress: this.userEmailAddress })
      .then(() => {
        this.template.querySelector('c-app-modal[data-id="childModal"]').displayModal(true);
        window.localStorage.setItem("modalClosed", true);
      })
      .catch(() => {});
  }

  closeModal() {
    const modal = this.template.querySelector('c-app-modal[data-id="childModal"]');
    if (!modal) return;
    modal.displayModal(false);
    window.localStorage.setItem("modalClosed", true);
  }

  handleModal(e) {
    e.preventDefault();
    e.stopPropagation();
    this.isModalActive = e.detail;
    window.sessionStorage.setItem("isModalPopup", true);
  }

  handleSkipLink() {
    this.skipLinkTriggered = true;
    const heading = this.template.querySelector('h1[data-id="skip-content"]');
    if (heading === null) return;
    this.template.querySelector(".main-content").scrollIntoView({ behavior: "smooth" });
    heading.focus();
  }

  handleCheckboxLabel() {
    return "* " + this.label.agreement;
  }
}
