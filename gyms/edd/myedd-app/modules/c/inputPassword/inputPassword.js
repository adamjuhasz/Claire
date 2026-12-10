import { LightningElement, api } from "lwc";
import labels from "c/labels";
import { getPasswordPolicy } from "c/api";

const HIDDEN_MARK = "ca-gov-icon-close-mark invisible";
const CHECK = "ca-gov-icon-check-mark";
const CLOSE = "ca-gov-icon-close-mark";
const TOGGLE_WIDTH = {
  es: "custom-width-input-password-vi",
  vi: "custom-width-input-password-vi",
  hy: "custom-width-input-password-hy",
  tl: "custom-width-input-password-tl",
};

const blank = (v) => v == null || v === "";

export default class InputPassword extends LightningElement {
  @api value;
  @api id;
  @api placeholder;
  @api name;
  @api label;
  @api required;
  @api alertText;
  @api passwordValue;
  @api validateSet;
  @api userEmail;
  @api focus;
  @api exclude;

  minLength;
  minLowercase;
  minUppercase;
  minSymbol;
  minNumber;
  showMinUpperLowercase = true;
  showMinNumError = true;
  showMinLen = true;
  showMinSym = true;
  checkValid = {};
  passwordPolicySuccess = false;
  checkOnlyForUpper = false;
  checkOnlyForLower = false;
  makePasswordBold = false;
  supportedPassword;
  runOnce = true;
  maxlength = 72;
  language;
  letterIconClass = HIDDEN_MARK;
  symbolIconClass = HIDDEN_MARK;
  lengthIconClass = HIDDEN_MARK;
  numberIconClass = HIDDEN_MARK;
  passwordHasError = false;
  labels = labels;
  visibility = labels.Registration_Pwd_Show;

  connectedCallback() {
    this.language = new URL(window.location.href).searchParams.get("language") || "";
    if (!this.exclude) this.handleInit();
  }

  get minLengthCriteriaText() {
    if (this.language === "ko") return String(this.minLength) + this.labels.Korean_Password_Validation;
    return this.labels.Use + String(this.minLength) + this.labels.Or_more_characters;
  }

  /** The password rules come from the server, so the checklist shows only the rules in force. */
  handleInit() {
    getPasswordPolicy()
      .then((rows) => {
        const policy = rows[0];
        this.minLength = policy.minLength__c;
        this.minLowercase = policy.minLowerCase__c;
        this.minNumber = policy.minNumber__c;
        this.minSymbol = policy.minSymbol__c;
        this.minUppercase = policy.minUpperCase__c;
        if (this.minNumber == 0) this.showMinNumError = false;
        else this.checkValid.checkNumCount = false;
        if (this.minLength == 0) this.showMinLen = false;
        else this.checkValid.checkPasswordLength = false;
        if (this.minUppercase == 0 && this.minLowercase == 0) this.showMinUpperLowercase = false;
        else {
          if (this.minUppercase != 0) {
            this.checkValid.checkUpper = false;
            this.checkOnlyForUpper = true;
          }
          if (this.minLowercase != 0) {
            this.checkValid.checkLower = false;
            this.checkOnlyForLower = true;
          }
        }
        if (this.minSymbol == 0) this.showMinSym = false;
        else this.checkValid.checkSymbol = false;
      })
      .catch(() => {});
  }

  renderedCallback() {
    if (!this.runOnce) return;
    this.runOnce = false;
    if (this.focus) this.focusInput();
    const width = TOGGLE_WIDTH[this.language];
    if (width) this.template.querySelector(".edd-password-toggle").classList.add(width);
  }

  get toggle() {
    return this.template.querySelector(".edd-password-toggle");
  }

  focusPassword() {
    this.toggle.classList.add("border-color");
    this.makeValidationMessageFalse();
  }
  handleFoucsOut() {
    this.toggle.classList.remove("border-color");
  }
  focusPasswordIcon() {
    this.toggle.classList.add("password-icon");
  }
  handleFoucsOutIcon() {
    this.toggle.classList.remove("password-icon");
  }

  @api
  showError(text) {
    this.passwordHasError = true;
    this.template.querySelector(".password-field").classList.add("edd-input-error");
    this.toggle.classList.add("edd-input-toggle-error");
    this.template.querySelector(".edd-alert-text").classList.remove("d-none");
    this.alertText = text;
  }

  @api
  hideError() {
    this.passwordHasError = false;
    this.template.querySelector(".password-field").classList.remove("edd-input-error");
    this.toggle.classList.remove("edd-input-toggle-error");
    this.template.querySelector(".edd-alert-text").classList.add("d-none");
  }

  @api
  get hasError() {
    return this.passwordHasError;
  }

  /** Show or hide what was typed; the field's type and the eye icon swap together. */
  flipVisibility() {
    const field = this.template.querySelector(".password-field");
    const icon = this.template.querySelector(".set-icon");
    const hidden = field.getAttribute("type") === "password";
    field.removeAttribute("type");
    field.setAttribute("type", hidden ? "text" : "password");
    this.visibility = hidden ? this.labels.Registration_Pwd_Hide : this.labels.Registration_Pwd_Show;
    icon.classList.remove(hidden ? "ca-gov-icon-eye" : "ca-gov-icon-eye-slash");
    icon.classList.add(hidden ? "ca-gov-icon-eye-slash" : "ca-gov-icon-eye");
  }
  iconClicked() {
    this.flipVisibility();
  }
  handleKeyDownIcon(e) {
    if (e.key === "Enter" || e.code === "Space") {
      this.flipVisibility();
      e.preventDefault();
    }
  }

  mark(row, ok) {
    const el = this.template.querySelector(`[data-id="${row}"]`);
    if (!el) return;
    el.classList.remove(ok ? "invalid" : "valid");
    el.classList.add(ok ? "valid" : "invalid");
  }

  handleChange(e) {
    this.template.querySelector(".edd-alert-text").classList.add("d-none");
    const typed = e.target.value;
    this.supportedPassword = typed.includes("\\") ? typed.replace(/[\\]/g, "\\\\") : typed;
    this.passwordValue = typed;

    if (this.name === "password" || this.name === "new-password") {
      this.dispatchEvent(new CustomEvent("change", { detail: { name: this.name, passwordField: true, userPassword: this.supportedPassword } }));
      const numbers = typed.replace(/[^0-9]/g, "").length;
      const symbols = typed.replace(/[ <>0-9a-z]/gi, "").length;
      const uppers = typed.replace(/[^A-Z]/g, "").length;
      const lowers = typed.replace(/[^a-z]/g, "").length;

      if (this.showMinUpperLowercase) {
        this.checkValid.checkLower = lowers >= this.minLowercase;
        this.checkValid.checkUpper = uppers >= this.minUppercase;
        this.mark("letter", this.checkValid.checkLower && this.checkValid.checkUpper);
      } else if (this.checkOnlyForUpper) {
        this.checkValid.checkUpper = uppers >= this.minUppercase;
        this.mark("letter", this.checkValid.checkUpper);
      } else if (this.checkOnlyForLower) {
        this.checkValid.checkLower = lowers >= this.minLowercase;
        this.mark("letter", this.checkValid.checkLower);
      }
      if (this.showMinNumError) {
        this.checkValid.checkNumCount = numbers >= this.minNumber;
        this.mark("number", this.checkValid.checkNumCount);
      }
      if (this.showMinLen) {
        this.checkValid.checkPasswordLength = typed.length >= this.minLength;
        this.mark("length", this.checkValid.checkPasswordLength);
      }
      if (this.showMinSym) {
        this.checkValid.checkSymbol = symbols >= this.minSymbol;
        this.mark("sym", this.checkValid.checkSymbol);
      }
      this.passwordPolicySuccess = Object.values(this.checkValid).reduce((all, one) => all && one);
    } else if (this.name === "Login password" || this.name === "Validate password") {
      this.dispatchEvent(new CustomEvent("change", { detail: { name: this.name, passwordField: true, userPassword: typed } }));
    } else {
      this.dispatchEvent(new CustomEvent("change", { detail: { name: this.name, passwordField: false, userPassword: this.supportedPassword } }));
    }

    this.letterIconClass = this.checkValid.checkLower && this.checkValid.checkUpper ? CHECK : CLOSE;
    this.symbolIconClass = this.checkValid.checkSymbol ? CHECK : CLOSE;
    this.lengthIconClass = this.checkValid.checkPasswordLength ? CHECK : CLOSE;
    this.numberIconClass = this.checkValid.checkNumCount ? CHECK : CLOSE;
  }

  /** Returns true, and shows the field's own message, when nothing was typed. */
  @api
  throwValidationIfFieldEmpty() {
    if (!blank(this.passwordValue)) {
      this.makePasswordBold = false;
      this.hideError();
      return false;
    }
    if (this.name === "Login password") this.showError(this.labels.PasswordRequired);
    if (this.name === "Validate password") this.showError(this.labels.PasswordRequiredSecurity);
    if (this.name === "password") {
      this.makePasswordBold = false;
      this.makeValidationMessageFalse();
      this.showError(this.labels.does_not_meet_the_requirements);
    }
    if (this.name === "confirm-new-password") this.showError(this.labels.Password_does_not_match);
    if (this.name === "confirm-password") this.showError(this.labels.Register_Enter_a_valid_password);
    if (this.name === "current-password") this.showError(this.labels.Enter_Current_Passsword);
    if (this.name === "new-password") {
      this.makeValidationMessageFalse();
      this.showError(this.labels.New_Password_Validation);
    }
    return true;
  }

  /** Once the field has been visited, every rule shows as unmet until it is met. */
  makeValidationMessageFalse() {
    this.template.querySelectorAll(".toAddCss").forEach((row) => {
      row.classList.remove("toAddCss");
      row.classList.add("invalid");
    });
    const input = this.template.querySelector("input");
    if (input.value === null || input.value === undefined || input.value === "") {
      this.letterIconClass = CLOSE;
      this.symbolIconClass = CLOSE;
      this.lengthIconClass = CLOSE;
      this.numberIconClass = CLOSE;
    }
  }

  @api
  passwordResult() {
    return this.passwordPolicySuccess;
  }

  @api
  focusInput() {
    const input = this.template.querySelector("input");
    if (input) input.focus();
  }

  @api
  checkPasswordSpecialCharacter() {
    if (blank(this.passwordValue)) return false;
    if (this.passwordValue.includes("<") || this.passwordValue.includes(">") || /([à-ž]|[À-Ž]|¡|¿)/.test(this.passwordValue)) {
      this.showError(this.labels.Accents_special_characters);
      this.makePasswordBold = false;
      return false;
    }
    return true;
  }

  get lengthIconAria() {
    return this.lengthIconClass === CHECK ? "Pass" : "Fail";
  }
  get letterIconAria() {
    return this.letterIconClass === CHECK ? "Pass" : "Fail";
  }
  get numberIconAria() {
    return this.numberIconClass === CHECK ? "Pass" : "Fail";
  }
  get symbolIconAria() {
    return this.symbolIconClass === CHECK ? "Pass" : "Fail";
  }
}
