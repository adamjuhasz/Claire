import { LightningElement, api } from "lwc";
import labels from "c/labels";
import { openSitePage } from "c/nav";
import { mfaChallengeVerify, mfaChallengeResend, getSecurityQuestionUser, closeSessionWithId, getSupportedLanguageList } from "c/api";

/** The code step of the login check: enter the code, ask for another, or learn that it expired. */
export default class MfaFactorChallenge extends LightningElement {
  @api passcodescreen;
  @api invalid;
  @api expire;
  @api factor;
  @api statetoken;
  @api factorid;
  @api factorChallengeDetail = {};
  @api showSpinner = false;
  @api hashEmail;
  @api languageChosen;
  @api decodedEmail;
  @api isModalActive = false;

  hashingEmail;
  secQuestion;
  uniqueId;
  securityQuestionToken;
  label = {
    InvalidPasscodeAnswer: labels.InvalidPasscodeAnswer,
    InvalidTokenProvided: labels.SessionTimeOut,
    Close: labels.Close,
    Email_Already_Resent_Message: labels.Email_Already_Resent_Message,
    Resent_Error_Message: labels.Resent_Error_Message,
    Text_Already_Resent_Message: labels.Text_Already_Resent_Message,
    Already_Called_Again_Message: labels.Already_Called_Again_Message,
    Email_Already_Resent: labels.Email_Already_Resent,
    Text_Already_Resent: labels.Text_Already_Resent,
    Already_Called_Again: labels.Already_Called_Again,
    Text_Resent: labels.Text_Resent,
    Email_Resent: labels.Email_Resent,
    Called_Again: labels.Called_Again,
    Verification_Code: labels.Verification_Code,
    Verification_Code_Expired_Header: labels.Verification_Code_Expired_Header,
    Verification_Code_Expired_Error_Message: labels.Verification_Code_Expired_Error_Message,
    Verify_your_Identity_Error_Note: labels.Verify_your_Identity_Error_Note,
    One_time_passcode_to_email: labels.One_time_passcode_to_email,
    Authentication_Text_Factor_Question: labels.Authentication_Text_Factor_Question,
    Resend_a_new_code_message: labels.Resend_a_new_code_message,
    One_time_passcode_to_voice_call: labels.One_time_passcode_to_voice_call,
    // The card over a wrong code is headed "Incorrect Code".
    Verify_your_Identity_Error_Header: labels.Card_Header_Error,
    One_time_passcode_to_mobile_text: labels.One_time_passcode_to_mobile_text,
    Enter_code_received_note: labels.Enter_code_received_note,
    Send_another_voice_call_link_note: labels.Send_another_voice_call_link_note,
    Resend_Voice_Call_Passcode_Message: labels.Resend_Voice_Call_Passcode_Message,
    Resend_SMS_Passcode_Message: labels.Resend_SMS_Passcode_Message,
    Resend_Email_Passcode_Message: labels.Resend_Email_Passcode_Message,
    Verify_your_Identity_Error_Note_Email: labels.Verify_your_Identity_Error_Note_Email,
    Authentication_Factor_Resend_Code_Email: labels.Authentication_Factor_Resend_Code_Email,
    Authentication_Factor_Resend_Code_Email_Text: labels.Authentication_Factor_Resend_Code_Email_Text,
    Authentication_Email_Factor_Question: labels.Authentication_Email_Factor_Question,
    Registration_Submit: labels.Registration_Submit,
    Resent_Email_Error_Message: labels.Resent_Email_Error_Message,
    BackToLogin: labels.Back_To_Login,
    Verify_page_link_Didnt_Didnt_get_the_call: labels.Verify_page_link_Didnt_Didnt_get_the_call,
  };
  isLoading = false;
  isAlreadyCalled = false;
  verifyEmail = false;
  verificationEmailExpired = false;
  invalidEmailCode = false;
  verifySMSCode = false;
  verificationSMSCodeExpired = false;
  invalidTextCode = false;
  verifyVoiceCode = false;
  verificationVoiceCodeExpired = false;
  invalidVoiceCode = false;
  showError = false;
  calloutErrorMsg = "";
  updateEmail = false;
  stateTokenValue;
  userEmailId;
  languageMap = new Map();
  booleanTrue = true;

  get isPassCodeScreen() {
    return this.verifyEmail || this.verifySMSCode || this.verifyVoiceCode;
  }
  get isVerificationExpired() {
    return this.verificationEmailExpired || this.verificationSMSCodeExpired || this.verificationVoiceCodeExpired;
  }
  get invalidPassCode() {
    return this.invalidVoiceCode || this.invalidTextCode || this.invalidEmailCode;
  }
  get isEmailFactor() {
    return this.factor && this.factor === "email";
  }
  get isSMSFactor() {
    return this.factor && this.factor === "sms";
  }
  get isVoiceFactor() {
    return this.factor && this.factor === "call";
  }
  get showVoicePassCode() {
    return this.isPassCodeScreen && this.isVoiceFactor;
  }
  get showEmailPassCode() {
    return this.isPassCodeScreen && this.isEmailFactor;
  }
  get showSMSPassCode() {
    return this.isPassCodeScreen && this.isSMSFactor;
  }
  get showVoiceInvalid() {
    return this.invalidPassCode && this.isVoiceFactor;
  }
  get showEmailInvalid() {
    return this.invalidPassCode && this.isEmailFactor;
  }
  get showSMSInvalid() {
    return this.invalidPassCode && this.isSMSFactor;
  }
  get buttonText() {
    return this.factor ? this.label.Registration_Submit : "";
  }
  get factorPassCodeNote() {
    if (this.factor === "email") return this.label.One_time_passcode_to_email.replace("{0}", this.factorChallengeDetail.factorProfileEmail);
    if (this.factor === "sms") return this.label.One_time_passcode_to_mobile_text.replace("{0}", this.factorChallengeDetail.factorProfilePhone);
    if (this.factor === "call") return this.label.One_time_passcode_to_voice_call.replace("{0}", this.factorChallengeDetail.factorProfilePhone);
    return "";
  }
  get modalHeader() {
    return this.factor === "email" ? this.label.Email_Resent : this.factor === "sms" ? this.label.Text_Resent : this.factor === "call" ? this.label.Called_Again : "";
  }
  get modalBodyMsg() {
    return this.factor === "email"
      ? this.label.Resend_Email_Passcode_Message
      : this.factor === "sms"
        ? this.label.Resend_SMS_Passcode_Message
        : this.factor === "call"
          ? this.label.Resend_Voice_Call_Passcode_Message
          : "";
  }
  get modalHeaderResentAgain() {
    return this.factor === "email" ? this.label.Email_Already_Resent : this.factor === "sms" ? this.label.Text_Already_Resent : this.factor === "call" ? this.label.Already_Called_Again : "";
  }
  get modalBodyMsgResentAgain() {
    return this.factor === "email"
      ? this.label.Email_Already_Resent_Message
      : this.factor === "sms"
        ? this.label.Text_Already_Resent_Message
        : this.factor === "call"
          ? this.label.Already_Called_Again_Message
          : "";
  }

  connectedCallback() {
    this.handleInit();
  }

  renderedCallback() {
    const header = this.template.querySelector(".comp-header");
    if (header != null) document.title = header.innerHTML;
  }

  @api
  handleInit() {
    const params = new URL(location.href).searchParams;
    this.stateTokenValue = params.get("stateToken");
    const hash = decodeURIComponent(window.localStorage.getItem("hashEmail"));
    this.userEmailId = `${encodeURIComponent(hash)}`;
    const language = params.get("language");
    this.languageChosen = language != null && language.length > 0 ? language : "en_US";
    this.handleSupportedLanguageDetails();
    this.identity = this.passcodescreen;
    const state = (location.hash || "").replace(/^#/, "").split("&")[0];
    const factorId = window.localStorage.getItem("factorid");
    const factor = window.localStorage.getItem("factor");
    const detail = JSON.parse(window.localStorage.getItem("factordetail"));
    if (typeof detail === "object" && detail !== null) this.factorChallengeDetail = detail;
    if (params.get("email") == "change") this.updateEmail = true;
    if (factorId != null && factorId.length > 0) {
      this.factorid = factorId;
      this.factor = factor;
    }
    if (state == "code") this.setValues(true, true, false, false, false);
    else if (state == "expired") this.setValues(false, false, true, false, false);
    this.setExpireAndInvalid(this.factor, this.identity, this.expire, this.invalid);
  }

  handleSupportedLanguageDetails() {
    getSupportedLanguageList()
      .then((rows) => {
        if (rows) for (const row of rows) this.languageMap.set(row.Language_Code__c, row);
      })
      .catch(() => {
        this.handleUnknowError();
      });
  }

  setValues(passcode, identity, expire, invalid, locked) {
    this.passcode = passcode;
    this.identity = identity;
    this.expire = expire;
    this.invalid = invalid;
    this.userAccountLocked = locked;
  }

  setExpireAndInvalid(factor, identity, expire, invalid) {
    if (factor === "sms") {
      this.verifySMSCode = identity;
      this.verificationSMSCodeExpired = expire;
      this.invalidTextCode = invalid;
    } else if (factor === "email") {
      this.verifyEmail = identity;
      this.verificationEmailExpired = expire;
      this.invalidEmailCode = invalid;
    } else if (factor === "call") {
      this.verifyVoiceCode = identity;
      this.verificationVoiceCodeExpired = expire;
      this.invalidVoiceCode = invalid;
    }
  }

  handlefactorDetails(event) {
    event.preventDefault();
    event.stopPropagation();
    if (this.isAlreadyCalled) return;
    this.isAlreadyCalled = true;
    this.stateToken = event.detail.stateToken;
    this.passcode = event.detail.passcode;
    this.factorid = event.detail.factorId || window.localStorage.getItem("factorid");
    this.factorType = event.detail.factorType;
    this.resetValues();
    this.isLoading = true;
    mfaChallengeVerify({ stateToken: this.stateToken, passcode: this.passcode, factorId: this.factorid, hashEmail: this.userEmailId })
      .then((r) => {
        const hasQuestion = window.localStorage.getItem("securityQuestion");
        if (r.cookieToken != null && r.cookieToken.length > 0 && this.updateEmail) {
          this.resetLocalStorage();
          window.localStorage.setItem("sessionStorage", r.cookieToken);
          window.sessionStorage.setItem(this.decodedEmail, r.cookieToken);
          this.navigateReturnToProfile();
        } else if (r.cookieToken != null && r.cookieToken.length > 0 && r.appLink != null) {
          this.securityQuestionToken = r.securityQuestionToken;
          window.localStorage.setItem("sessionStorage", r.cookieToken);
          window.localStorage.setItem("sessionId", r.sessionId);
          window.localStorage.setItem("expirationTime", r.sessionExpirationTime);
          window.sessionStorage.setItem(this.decodedEmail, r.cookieToken);
          const appLink = r.appLink;
          if (hasQuestion && hasQuestion != "false") this.navigateToAppLink(appLink);
          else if (this.decodedEmail != null && this.decodedEmail.length > 0) {
            // An account with no security question yet sets one up before it reaches the site.
            getSecurityQuestionUser({ email: this.decodedEmail })
              .then((user) => {
                this.secQuestion = user.securityQuestion;
                if (this.secQuestion != null && this.secQuestion != "" && this.secQuestion != "null") this.navigateToAppLink(appLink);
                else this.navigateToMFASecurityQuestion();
              })
              .catch(() => {
                this.handleUnknowError();
              });
          }
        } else if (r.status == "Expired") {
          this.isLoading = false;
          this.identity = false;
          this.expire = true;
          this.invalid = false;
          this.setExpireAndInvalid(this.factorType, this.identity, this.expire, this.invalid);
          location.assign("#expired");
        } else if (r.status.toLowerCase() == "forbidden") {
          if (r.errorSummary.toLowerCase() == "user locked") {
            this.resetLocalStorage();
            this.navigateToAccountLocked();
            return;
          }
          if (r.errorSummary != this.label.InvalidPasscodeAnswer) {
            this.handleUnknowError();
            return;
          }
          this.invalid = true;
          this.isLoading = false;
          this.identity = false;
          this.expire = false;
          this.setExpireAndInvalid(this.factorType, this.identity, this.expire, this.invalid);
        } else if (r.status == "PASSWORD_EXPIRED") {
          this.securityQuestionToken = r.securityQuestionToken;
          openSitePage(
            "/s/scppasswordexpired?language=" + this.languageChosen + "&statetoken=" + this.stateTokenValue + "&userEmail=" + this.userEmailId + "&token=" + this.securityQuestionToken,
          );
        } else {
          this.cardType = "error";
          this.handleUnknowError();
          this.isLoading = false;
        }
      })
      .catch(() => {
        this.cardType = "error";
        this.handleUnknowError();
        this.isLoading = false;
      })
      .finally(() => {
        this.isAlreadyCalled = false;
      });
  }

  resetLocalStorage() {
    for (const key of ["factorid", "phone", "hashEmail", "factor", "factordetail", "updatePassword", "oldPassword", "securityQuestion", "updatepassword"]) {
      window.localStorage.removeItem(key);
    }
    window.sessionStorage.removeItem("requestStartTime");
  }

  showCodeScreen() {
    this.isLoading = false;
    this.identity = true;
    this.invalid = false;
    this.expire = false;
    this.setExpireAndInvalid(this.factorType, this.identity, this.expire, this.invalid);
  }

  showAlreadySent() {
    this.showCodeScreen();
    this.template.querySelector('c-app-modal[data-id="childModalResentAgain"]').displayModal(true);
    window.localStorage.setItem("modalClosed", true);
  }

  handleNewCodeFactor(event) {
    event.preventDefault();
    event.stopPropagation();
    this.resetValues();
    const stateToken = event.detail.stateToken;
    const factorId = event.detail.factorId;
    const factorType = event.detail.factortype;
    const sentAt = window.sessionStorage.getItem("requestStartTime");
    // A text or call sent in the last 30 seconds is not sent again.
    if (factorType != "email" && sentAt != null && sentAt.length > 0) {
      if ((new Date().getTime() - new Date(sentAt).getTime()) / 1000 <= 30) {
        this.showAlreadySent();
        return;
      }
    }
    mfaChallengeResend({ stateToken, factorId })
      .then((r) => {
        if (r.calloutResponse === "ERROR") {
          this.calloutErrorMsg = r.errorSummary;
          if (this.calloutErrorMsg.includes(this.label.Resent_Error_Message) || this.calloutErrorMsg.includes(this.label.Resent_Email_Error_Message)) this.showAlreadySent();
          if (this.calloutErrorMsg.includes(this.label.InvalidTokenProvided)) this.navigateToSessionTimeout();
          this.cardType = "error";
          this.factorid = factorId;
          this.statetoken = stateToken;
        } else {
          this.showCodeScreen();
          this.template.querySelector('c-app-modal[data-id="childModal"]').displayModal(true);
          window.localStorage.setItem("modalClosed", true);
          this.factor = r.factorType;
          this.factorChallengeDetail = { ...r };
          window.localStorage.setItem("factorid", r.factorId);
          window.localStorage.setItem("factor", r.factorType);
          window.localStorage.setItem("factordetail", JSON.stringify(this.factorChallengeDetail));
          this.dispatchEvent(new CustomEvent("factortype", { detail: { factor: r.factorType, id: r.factorId, factorChallenge: this.factorChallengeDetail } }));
          window.sessionStorage.setItem("requestStartTime", new Date());
        }
      })
      .catch(() => {
        this.cardType = "error";
        this.handleUnknowError();
      });
  }

  closeModal() {
    const modal = this.template.querySelector('c-app-modal[data-id="childModal"]');
    if (modal) {
      window.localStorage.setItem("modalClosed", true);
      modal.displayModal(false);
    }
  }

  closeResentModal() {
    const modal = this.template.querySelector('c-app-modal[data-id="childModalResentAgain"]');
    if (modal) {
      window.localStorage.setItem("modalClosed", true);
      modal.displayModal(false);
    }
  }

  navigateToMFASecurityQuestion() {
    openSitePage("/s/securityquestion?language=" + this.languageChosen + "&userEmail=" + this.hashEmail + "&token=" + this.securityQuestionToken + "#squestion");
  }

  resetValues() {
    this.closeModal();
    this.closeResentModal();
    this.cardType = "error";
    this.showError = false;
  }

  returnToLogin() {
    openSitePage("/s/scplogin?language=" + this.languageChosen);
  }

  navigateToAccountLocked() {
    openSitePage("/s/scpaccountlocked?language=" + this.languageChosen + "&userEmail=" + this.hashEmail);
  }

  navigateReturnToProfile() {
    openSitePage("/s/scpprofile?language=" + this.languageChosen + "&userEmail=" + this.hashEmail + "&email=change");
  }

  handleUnknowError() {
    openSitePage("/s/unknown-error?language=" + this.languageChosen);
  }

  navigateToSessionTimeout() {
    openSitePage("/s/scpsessiontimeout?language=" + this.languageChosen);
  }

  makeUserSessionOut() {
    closeSessionWithId({ uniqueNumber: this.uniqueId })
      .then((r) => {
        if (r && r.logoutViaSLO === true) window.open(r.logoutURL, "_self");
        else this.resetLocalStorage();
      })
      .catch(() => {
        this.resetLocalStorage();
      });
  }

  @api
  focusHeader() {
    if (this.isPassCodeScreen || this.invalidPassCode) this.template.querySelector("c-passcode").focusHeader();
    else if (this.isVerificationExpired) {
      const header = this.template.querySelector('h1[data-id="skip-content"]');
      if (header !== null) header.focus();
    }
  }

  navigateToAppLink(appLink) {
    this.resetLocalStorage();
    const code = new URL(location.href).searchParams.get("language");
    const row = this.languageMap.get(code);
    const sessionLanguage = row && row !== "undefined" && row.Session_Language__c ? row.Session_Language__c : "en-US";
    window.localStorage.setItem("sessionLanguage", sessionLanguage);
    window.localStorage.setItem("back_screen", "mfachallenge");
    openSitePage(appLink);
  }
}
