import { LightningElement } from "lwc";
import labels from "c/labels";
import { openSitePage } from "c/nav";
import {
  activateFactor,
  resendCode,
  decodeUserEmail,
  getUserId,
  homePageRedirection,
  enrollSMS,
  getSupportedLanguageList,
  isGuestUser,
} from "c/api";

const NOT_SENT = ["sms_not_requested", "updation_failed", "wait_30sec"];
const FIVE_MINUTES = 3e5;

/** Login verification setup: a phone number, then the code sent to it by text or by call. */
export default class EnrollMFA extends LightningElement {
  label = {
    enrollment_header: labels.Enrollment_verify_header,
    Enrollment_Verified_Text: labels.Enrollment_Verified_Text,
    Enroll_verify_identity_header: labels.Enroll_verify_identity_header,
    Text_Already_Resent: labels.Text_Already_Resent,
    Text_Already_Resent_Body: labels.Text_Already_Resent_Message,
    Already_Called_Again: labels.Already_Called_Again,
    Already_Called_Again_Body: labels.Already_Called_Again_Message,
    verification_option: labels.enroll_verification_option,
    Enrollment_verify_header: labels.Enrollment_verify_header,
    Enrollment_verify_body: labels.Enrollment_verify_body,
    Verify_Success_button: labels.Verify_Success_button,
    card_header_error: labels.Card_Header_Error,
    card_body_msg: labels.Card_Body_Msg,
    Verify_page_link_call_diff_phone_number: labels.Verify_page_link_call_diff_phone_number,
    Verify_Page_Append_Txt: labels.Verify_Page_Append_Txt,
    Verify_Page_call_again: labels.Verify_Page_call_again,
    MFAEnrollment_Text_Code_Expired_Message: labels.MFAEnrollment_Text_Code_Expired_Message,
    MFAEnrollment_Call_Code_Expired_Message: labels.MFAEnrollment_Call_Code_Expired_Message,
    Verify_page_link_Didnt_Didnt_get_the_call: labels.Verify_page_link_Didnt_Didnt_get_the_call,
    verify_sms_header: labels.enroll_verify_code_sms_header,
    verify_sms_body: labels.enroll_verify_code_sms_body,
    Verify_Enter_The_Code_You_Received: labels.Verify_Enter_The_Code_You_Received,
    Verify_call_body_msg: labels.Verify_call_body_msg,
    Registration_Submit: labels.Registration_Submit,
    verify_sms_input: labels.enroll_verification_code,
    Expired_Page_Text_Again_Button: labels.Expired_Page_Text_Again_Button,
    Text_again: labels.Text_again,
    text_a_different_number: labels.text_a_different_number,
    Or: labels.Or,
    Resend_Voice_Call_Passcode_Message: labels.Resend_Voice_Call_Passcode_Message,
    Resend_SMS_Passcode_Message: labels.Resend_SMS_Passcode_Message,
    Authentication_Text_Factor_Question: labels.Authentication_Text_Factor_Question,
    Called_Again: labels.Called_Again,
    Text_Resent: labels.Text_Resent,
    Close: labels.Close,
  };
  enrollTextScreen = false;
  enrollPhoneScreen = false;
  verifiedSMS = false;
  booleanTrue = true;
  EnterCallCode = false;
  codeStatus;
  factorType;
  factorId;
  startExp;
  stopExp;
  showCallSuccessPage;
  showCallExpiredPage;
  showCallInvalidPage;
  showTextExpiredPage;
  showTextInvalidPage;
  callFactorId;
  itsExpired = false;
  userPhoneNumber;
  encodedPhoneNumber;
  bodymsg;
  UserPassCode;
  authenticationButtonTextIcon = "ca-gov-icon-chat edd-icon";
  showTemplate = true;
  userId;
  enrollSmsFactorId;
  showResendCode = true;
  enrollTextSuccessScreen = false;
  verifybodyWithPhone;
  phoneNumber;
  hashingEmail;
  urlType;
  languageChosen;
  profileScreen = false;
  showSpinner = false;
  _handler;
  resendCodeSuccessMessage = "resend code success";
  thirtySecondsMessage = "wait 30 seconds";
  apiCallLimitsMessage = "too many requests";
  uniqueNumber;
  isModalActive = false;
  storeCookieToken;
  languageMap = new Map();
  mfaToken;

  // One screen shows at a time; each of these is the live template's own test.
  get showEnrollText() {
    return this.showTemplate && this.enrollTextScreen;
  }
  get showTextCode() {
    return this.showTemplate && this.enrollTextSuccessScreen;
  }
  get showTextVerified() {
    return this.showTemplate && this.verifiedSMS;
  }
  get showTextExpired() {
    return this.showTemplate && this.showTextExpiredPage;
  }
  get showTextInvalid() {
    return this.showTemplate && this.showTextInvalidPage;
  }
  get showEnrollPhone() {
    return this.showTemplate && this.enrollPhoneScreen;
  }
  get showCallCode() {
    return this.showTemplate && this.EnterCallCode;
  }
  get showCallSuccess() {
    return this.showTemplate && this.showCallSuccessPage;
  }
  get showCallExpired() {
    return this.showTemplate && this.showCallExpiredPage;
  }
  get showCallInvalid() {
    return this.showTemplate && this.showCallInvalidPage;
  }

  async connectedCallback() {
    const back = window.localStorage.getItem("back_screen");
    if (back != null && back.length > 0) window.history.forward();
    window.addEventListener("hashchange", (this._handler = this.handleURLChange.bind(this)));
    this.handleScreens();
    const params = new URL(location.href).searchParams;
    const language = params.get("language");
    this.languageChosen = language != null && language.length > 0 ? language : "en_US";
    this.handleSupportedLanguageDetails();
    const hash = `${encodeURIComponent(params.get("userEmail"))}`;
    this.mfaToken = params.get("token");
    this.hashingEmail = hash;
    if (hash == null || hash.length === 0) return;
    const email = window.sessionStorage.getItem(hash);
    this.storeCookieToken = window.sessionStorage.getItem(email);
    if (this.storeCookieToken == null || this.storeCookieToken.length === 0) return;
    if (email != null && email.length > 0) this.getOktaUserDetail(email);
    else {
      try {
        const decoded = await decodeUserEmail({ encodedEmail: hash, compName: "enrollMFA.js" });
        window.sessionStorage.setItem(hash, decoded);
        const user = await getUserId({ email: decoded });
        this.userId = user.id;
        this.uniqueNumber = user.profile.uniqueNumber;
      } catch (e) {
        return;
      }
    }
    if (params.get("navToProfile") === "true") this.profileScreen = true;
  }

  handleSupportedLanguageDetails() {
    getSupportedLanguageList({})
      .then((rows) => {
        if (rows) for (const row of rows) this.languageMap.set(row.Language_Code__c, row);
      })
      .catch(() => {
        this.navigateToUnknownerror();
      });
  }

  getOktaUserDetail(email) {
    getUserId({ email })
      .then((user) => {
        this.userId = user.id;
        this.uniqueNumber = user.profile.uniqueNumber;
      })
      .catch(() => {
        this.handleUnknowError();
      });
  }

  handleURLChange() {
    this.handleScreens();
  }

  lastFour(phone) {
    return phone[phone.length - 4] + phone[phone.length - 3] + phone[phone.length - 2] + phone[phone.length - 1];
  }

  // The address picks the screen: enroll=text|phone names the method, the hash names the step.
  handleScreens() {
    const step = (location.hash || "").replace(/^#/, "").split("&")[0];
    const enroll = new URL(location.href).searchParams.get("enroll");
    const first = step == "" || step == null || step.length === 0;
    this.callFactorId = window.localStorage.getItem("factorid");
    this.userPhoneNumber = window.localStorage.getItem("phone");
    if (enroll === "text") {
      this.urlType = "sms";
      if (first) {
        this.enrollTextScreen = true;
        this.enrollPhoneScreen = false;
        this.enrollTextSuccessScreen = false;
        this.showTextInvalidPage = false;
      }
    } else if (enroll === "phone") {
      this.urlType = "call";
      if (first) {
        this.enrollPhoneScreen = true;
        this.enrollTextScreen = false;
        this.EnterCallCode = false;
        this.showCallInvalidPage = false;
      }
    }
    this.enrollSmsFactorId = window.localStorage.getItem("factorid");
    this.phoneNumber = window.localStorage.getItem("phone");
    if (enroll === "text" && step == "smscode") {
      if (this.enrollSmsFactorId != null && this.enrollSmsFactorId.length > 0 && this.phoneNumber != null && this.phoneNumber.length > 0) {
        this.encodedPhoneNumber = this.lastFour(this.phoneNumber);
        this.enrollTextScreen = false;
        this.enrollPhoneScreen = false;
        this.verifybodyWithPhone = this.label.verify_sms_body.replace(0, this.encodedPhoneNumber);
        this.enrollTextSuccessScreen = true;
        this.showTextExpiredPage = false;
        this.showTextInvalidPage = false;
        this.verifiedSMS = false;
      }
    } else if (enroll === "text" && step == "expired") {
      this.enrollTextSuccessScreen = false;
      this.enrollTextScreen = false;
      this.showTextExpiredPage = true;
      this.showTextInvalidPage = false;
      this.verifiedSMS = false;
    } else if (enroll === "text" && step == "success") {
      this.verifiedSMS = true;
      this.enrollTextScreen = false;
      this.enrollTextSuccessScreen = false;
      this.showTextExpiredPage = false;
      this.showTextInvalidPage = false;
    } else if (enroll === "phone" && step == "callcode") {
      if (this.userPhoneNumber != null && this.userPhoneNumber.length > 0 && this.callFactorId != null && this.callFactorId.length > 0) {
        this.encodedPhoneNumber = this.lastFour(this.userPhoneNumber);
        this.bodymsg = this.label.Verify_call_body_msg.replace(0, this.encodedPhoneNumber);
        this.enrollPhoneScreen = false;
        this.showCallExpiredPage = false;
        this.showCallInvalidPage = false;
        this.EnterCallCode = true;
        this.showCallSuccessPage = false;
      }
    } else if (enroll === "phone" && step == "success") {
      this.EnterCallCode = false;
      this.showCallInvalidPage = false;
      this.showCallExpiredPage = false;
      this.showCallSuccessPage = true;
      this.enrollPhoneScreen = false;
    } else if (enroll === "phone" && step == "expired") {
      this.EnterCallCode = false;
      this.showCallSuccessPage = false;
      this.showCallInvalidPage = false;
      this.showCallExpiredPage = true;
      this.enrollPhoneScreen = false;
    }
  }

  disconnectedCallback() {
    window.removeEventListener("hashchange", this._handler);
  }

  get modalHeader() {
    return this.urlType === "sms" ? this.label.Text_Resent : this.urlType === "call" ? this.label.Called_Again : "";
  }
  get modalBodyMsg() {
    return this.urlType === "sms" ? this.label.Resend_SMS_Passcode_Message : this.urlType === "call" ? this.label.Resend_Voice_Call_Passcode_Message : "";
  }
  get modalHeaderResentAgain() {
    return this.urlType === "sms" ? this.label.Text_Already_Resent : this.urlType === "call" ? this.label.Already_Called_Again : "";
  }
  get modalBodyMsgResentAgain() {
    return this.urlType === "sms" ? this.label.Text_Already_Resent_Body : this.urlType === "call" ? this.label.Already_Called_Again_Body : "";
  }

  modal(id) {
    return this.template.querySelector('c-app-modal[data-id="' + id + '"]');
  }

  showModal(id) {
    this.modal(id).displayModal(true);
    window.localStorage.setItem("modalClosed", true);
  }

  // A second send inside 30 seconds of the last one is refused here, before any call is made.
  sentRecently() {
    const at = window.sessionStorage.getItem("requestStartTime");
    if (at == null || at.length === 0) return null;
    return (new Date().getTime() - new Date(at).getTime()) / 1e3 <= 30;
  }

  handleEnrollResponse(event) {
    this.startExp = new Date();
    this.enrollSmsFactorId = event.detail.factorId;
    this.phoneNumber = event.detail.phoneNumber;
    if (this.enrollSmsFactorId) {
      this.verifybodyWithPhone = this.label.verify_sms_body.replace(0, this.phoneNumber.substr(8));
      this.enrollTextSuccessScreen = true;
      this.enrollTextScreen = false;
      this.enrollPhoneScreen = false;
      location.assign("#smscode");
    } else {
      this.enrollTextScreen = false;
      this.enrollPhoneScreen = false;
    }
  }

  anchorLink(event) {
    this.factorType = event.detail.factortype;
    this.factorId = event.detail.factorId;
    if (this.sentRecently()) {
      this.showModal("childModalResentAgain");
      this.showResendCode = false;
      return;
    }
    resendCode({ userId: this.hashingEmail, factorId: this.factorId, factorType: this.factorType, token: this.mfaToken })
      .then((r) => {
        this.itsExpired = false;
        this.startExp = new Date();
        if (r == "STAGED" || r.includes("success")) {
          this.verifybodyWithPhone = this.label.verify_sms_body.replace(0, this.phoneNumber.substr(8));
          this.enrollTextSuccessScreen = true;
          this.showTextExpiredPage = false;
          this.showTextInvalidPage = false;
          this.showModal("childModal");
          location.assign("#smscode");
          window.sessionStorage.setItem("requestStartTime", new Date());
        } else if (r.includes(this.thirtySecondsMessage)) {
          this.showModal("childModalResentAgain");
          this.showResendCode = false;
        } else this.navigateToUnknownerror();
      })
      .catch(() => {});
  }

  // "Text a different number" and "Call a different number" reload the phone number step.
  anchorLinkTwo(event) {
    this.factorType = event.detail.factortype;
    this.factorId = event.detail.factorId;
    const recent = this.sentRecently();
    if (recent == null) return;
    if (recent) {
      this.showModal("childModalResentAgain");
      this.showResendCode = false;
      return;
    }
    window.open(location.href.split("#")[0], "_self");
  }

  closeModal() {
    if (this.modal("childModal")) {
      window.localStorage.setItem("modalClosed", true);
      this.modal("childModal").displayModal(false);
    }
  }

  closeResentModal() {
    if (this.modal("childModalResentAgain")) {
      window.localStorage.setItem("modalClosed", true);
      this.modal("childModalResentAgain").displayModal(false);
    }
  }

  smsScreenResponse() {
    if (this.codeStatus == "success" && this.factorType == "sms" && this.profileScreen) this.navigateToProfile();
    else if (this.codeStatus == "success" && this.factorType == "sms") {
      this.showSpinner = false;
      this.showTemplate = true;
      this.verifiedSMS = true;
      this.enrollTextScreen = false;
      this.enrollTextSuccessScreen = false;
      this.showTextExpiredPage = false;
      this.showTextInvalidPage = false;
      location.assign("#success");
    } else if ((this.factorType == "sms" && this.itsExpired == true) || this.codeStatus == "expired") {
      this.showSpinner = false;
      this.showTemplate = true;
      this.enrollTextSuccessScreen = false;
      this.enrollTextScreen = false;
      this.showTextExpiredPage = true;
      this.showTextInvalidPage = false;
      location.assign("#expired");
    } else if (this.codeStatus == "invalid" && this.factorType == "sms") {
      this.showSpinner = false;
      this.showTemplate = true;
      this.showResendCode = true;
      this.enrollTextSuccessScreen = false;
      this.enrollTextScreen = false;
      this.showTextExpiredPage = false;
      this.showTextInvalidPage = true;
      const form = this.template.querySelector(".reset");
      if (form != null) form.resetValues();
    }
  }

  verifyingPhone(event) {
    if (event.detail.EnterCallCode) {
      this.factorType = "call";
      this.userPhoneNumber = event.detail.userPhoneNumber;
      this.callFactorId = event.detail.callFactorId;
      this.EnterCallCode = true;
      this.enrollPhoneScreen = false;
      location.assign("#callcode");
    }
    this.encodedPhoneNumber = this.lastFour(this.userPhoneNumber);
    this.bodymsg = this.label.Verify_call_body_msg.replace(0, this.encodedPhoneNumber);
    this.startExp = new Date();
  }

  async verifyCode(event) {
    const detail = event.detail;
    const fromProfile = new URL(location.href).searchParams.get("navToProfile");
    if (fromProfile != null && fromProfile.length > 0 && (await this.guestUserCheck())) {
      this.redirectToHomePageInactive();
      return;
    }
    this.UserPassCode = detail.UserPassCode;
    this.factorType = detail.factortype;
    this.stopExp = new Date();
    this.itsExpired = Math.abs(this.startExp - this.stopExp) >= FIVE_MINUTES;
    if (this.factorType !== "call" && this.factorType !== "sms") return;
    const call = this.factorType === "call";
    this.showSpinner = true;
    this.showTemplate = false;
    if (this.storeCookieToken == null || this.storeCookieToken.length === 0) return;
    activateFactor({
      userId: this.hashingEmail,
      factorId: call ? this.callFactorId : this.enrollSmsFactorId,
      passCode: this.UserPassCode,
      uniqueNumber: this.uniqueNumber,
      phoneNumber: this.userPhoneNumber,
      updateST: false,
      sendEmail: true,
      token: this.mfaToken,
    })
      .then((r) => {
        if (r == "Not Activated") this.navigateToUnknownerror();
        else {
          if (r.includes(this.apiCallLimitsMessage)) {
            this.codeLockedScreen();
            return;
          }
          if (r == "ACTIVE") this.codeStatus = "success";
          else if (r == "Invalid Passcode/Answer" && this.itsExpired) this.codeStatus = "expired";
          else this.codeStatus = "invalid";
        }
        if (call) this.redirectPage();
        else this.smsScreenResponse();
      })
      .catch(() => {
        this.showSpinner = false;
        this.navigateToUnknownerror();
      })
      .finally(() => {
        this.resetPassCodeValues();
      });
  }

  callAgain() {
    this.startExp = new Date();
    this.itsExpired = false;
    const factorId = window.localStorage.getItem("factorid");
    if (this.sentRecently()) {
      this.showCallInvalidPage = false;
      this.EnterCallCode = true;
      this.showModal("childModalResentAgain");
      return;
    }
    resendCode({ userId: this.hashingEmail, factorId, factorType: "Call", token: this.mfaToken })
      .then((r) => {
        if (r.includes(this.resendCodeSuccessMessage)) {
          this.showCallInvalidPage = false;
          this.EnterCallCode = true;
          this.showModal("childModal");
          location.assign("#callcode");
          window.sessionStorage.setItem("requestStartTime", new Date());
        } else if (r.includes(this.thirtySecondsMessage)) {
          this.showCallInvalidPage = false;
          this.EnterCallCode = true;
          this.showModal("childModalResentAgain");
        } else this.navigateToUnknownerror();
      })
      .catch(() => {
        this.navigateToUnknownerror();
      });
  }

  redirectPage() {
    if (this.codeStatus == "success" && this.profileScreen) this.navigateToProfile();
    else if (this.codeStatus == "success") {
      this.showSpinner = false;
      this.showTemplate = true;
      this.EnterCallCode = false;
      this.showCallInvalidPage = false;
      this.showCallExpiredPage = false;
      this.enrollPhoneScreen = false;
      location.assign("#success");
      this.showCallSuccessPage = true;
    } else if (this.codeStatus == "expired") {
      this.showSpinner = false;
      this.showTemplate = true;
      this.EnterCallCode = false;
      this.showCallSuccessPage = false;
      this.showCallInvalidPage = false;
      this.showCallExpiredPage = true;
      location.assign("#expired");
    } else if (this.codeStatus == "invalid") {
      this.showSpinner = false;
      this.showTemplate = true;
      this.EnterCallCode = false;
      this.showCallSuccessPage = false;
      const form = this.template.querySelector(".resetcall");
      if (form != null) form.resetValues();
      this.showCallExpiredPage = false;
      this.showCallInvalidPage = true;
    }
  }

  resetPassCodeValues() {
    this.template.querySelectorAll("c-passcode").forEach((form) => {
      form.resetValues();
    });
  }

  redirectToOptionScreen() {
    const params = new URL(location.href).searchParams;
    const fromProfile = params.get("navToProfile");
    const oldFactor = params.get("oldFactorEnrolled");
    let url = "/s/securityquestion?language=" + this.languageChosen + "&show=auth&userEmail=" + this.hashingEmail;
    if (fromProfile != null && fromProfile.length > 0) url += "&navToProfile=true";
    if (oldFactor != null && oldFactor.length > 0) url += "&oldFactorEnrolled=" + oldFactor;
    openSitePage(url);
  }

  redirectToHome() {
    const params = new URL(location.href).searchParams;
    let sessionLanguage = "en-US";
    const row = this.languageMap.get(params.get("language"));
    if (row != null && row != "undefined" && row.Session_Language__c != null) sessionLanguage = row.Session_Language__c;
    window.localStorage.setItem("sessionLanguage", sessionLanguage);
    window.localStorage.setItem("back_screen", "enrollmfa");
    window.localStorage.removeItem("factorid");
    window.localStorage.removeItem("phone");
    window.sessionStorage.removeItem("requestStartTime");
    const detail = JSON.parse(window.localStorage.getItem("factordetail"));
    homePageRedirection({ sessionToken: window.localStorage.getItem("sessionStorage"), userId: detail?.oktaUserId })
      .then((url) => {
        const expires = window.localStorage.getItem("expirationTime");
        if (new Date(expires) - new Date() > 0) {
          if (url.includes("sessionToken")) {
            window.localStorage.removeItem("sessionStorage");
            openSitePage(url);
          }
        } else this.handleUnknowError();
      })
      .catch(() => {});
  }

  // "Call Again" on the expired screen places a fresh call to the same number.
  ifCalledAgain() {
    if (this.storeCookieToken == null || this.storeCookieToken.length === 0) return;
    enrollSMS({ userId: this.hashingEmail, factorType: "call", phoneNumber: this.userPhoneNumber, token: this.mfaToken })
      .then((r) => {
        if (!NOT_SENT.includes(r)) {
          this.startExp = new Date();
          this.showCallExpiredPage = false;
          this.EnterCallCode = true;
          location.assign("#callcode");
          window.sessionStorage.setItem("requestStartTime", new Date());
        } else this.navigateToUnknownerror();
      })
      .catch(() => {
        this.navigateToUnknownerror();
      });
  }

  navigateToProfile() {
    openSitePage("/s/scpprofile?language=" + this.languageChosen + "&userEmail=" + this.hashingEmail + "#navToProfile");
  }

  handleUnknowError() {
    openSitePage("/s/unknown-error?language=" + this.languageChosen);
  }

  navigateToUnknownerror() {
    window.localStorage.setItem("enrollMfa", location.href);
    openSitePage("/s/unknown-error?language=" + this.languageChosen + "#enrolledFailed");
  }

  codeLockedScreen() {
    const params = new URL(location.href).searchParams;
    const fromProfile = params.get("navToProfile");
    const oldFactor = params.get("oldFactorEnrolled");
    let url = "/s/enroll-verification-locked?language=" + this.languageChosen + "&userEmail=" + this.hashingEmail;
    if (fromProfile != null && fromProfile.length > 0) url += "&navToProfile=true";
    if (oldFactor != null && oldFactor.length > 0) url += "&oldFactorEnrolled=" + oldFactor;
    openSitePage(url);
  }

  handleModal(event) {
    event.preventDefault();
    event.stopPropagation();
    this.isModalActive = event.detail;
    window.sessionStorage.setItem("isModalPopup", true);
  }

  handleSkipLink() {
    this.template.querySelector(".main-content").scrollIntoView({ behavior: "smooth" });
    const screen = this.template.querySelector("c-message") || this.template.querySelector("c-passcode") || this.template.querySelector("c-enroll-s-m-s-factor");
    if (screen !== null) screen.focusHeader();
  }

  guestUserCheck() {
    this.showSpinner = true;
    return isGuestUser({})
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
}
