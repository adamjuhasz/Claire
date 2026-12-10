import { LightningElement, api } from "lwc";
import labels from "c/labels";
import { openSitePage } from "c/nav";
import { loadStyle, resourceUrl } from "lightning/platformResourceLoader";
import {
  enrollSecurityQuestion,
  changeSecurityQuestion,
  decodeUserEmail,
  homePageRedirection,
  isGuestUser,
  checkSecurityQuestion,
  getOktaSecQuestionSettingsByLanguage,
  getSupportedLanguageList,
  decodePassword,
} from "c/api";

const NOT_PLAIN = "[^a-zA-Z0-9 ]";
const WEAK_ANSWER = "securityAnswer: The security question answer is too weak, answer must not be part of the question";
const ANSWER_IS_USERNAME = "securityAnswer: The field cannot be your username";
const hashState = () => (location.hash || "").replace(/^#/, "").split("&")[0];

/**
 * The security question page. One address, several screens chosen by the hash:
 * the question form (#squestion, #mfacheck, or an "update" address), "Security
 * Question Saved" (#success), "System Error" (#error), and the choice of how
 * login codes are sent (#auth, or show=auth).
 */
export default class SecurityQuestion extends LightningElement {
  @api userId;
  @api password;

  answerValue = "";
  secQuestionList = [];
  selectedValue = "";
  required = true;
  showSuccessMsg = false;
  showErrorMsg = false;
  alertText;
  alertTextAnswer;
  hashingEmail;
  secquestionVerify = false;
  minlength = 4;
  maxlength = 60;
  profileScreen = false;
  securityQuestionInitial;
  securityQuestionUpdate = false;
  securityQuestionValue;
  decodedEmail;
  showAuthenticationScreen = false;
  authenticationButtonTextIcon = "ca-gov-icon-chat edd-icon";
  authenticationButtonPhoneIcon = " ca-gov-icon-phone edd-icon";
  // The live page names the text button "phone" and the call button "text".
  authenticationButtonTextName = "phone";
  authenticationButtonPhoneName = "text";
  authenticationButtonType = "primary";
  oktaUserId;
  question;
  languageChosen;
  runOnce = true;
  secQuestion;
  _handler;
  sessionToken;
  isLoading = false;
  uniqueNumber;
  isModalActive = false;
  storeCookieToken;
  selectedLanguage;
  languageMap = new Map();
  skipLinkTriggered;
  questionHasError = false;
  answerHasError = false;
  secToken;
  mfaToken;
  loadDropdown = false;
  selectedQuestionLabel;
  booleanTrue = true;
  label = {
    SecurityQuestionUpdate: labels.Security_Layer_Security_Question_Update,
    requiredField: labels.Register_Reqiured,
    Security_Layer_Security_Question: labels.Security_Layer_Security_Question,
    Security_Question_Title: labels.Security_Question_Title,
    Security_Question: labels.Security_Question,
    Select_a_question: labels.Select_a_question,
    Answer_Field_Label: labels.Answer_Field_Label,
    submit: labels.Registration_Submit,
    Security_Question_Success_Header_Message: labels.Security_Question_Success_Header_Message,
    Security_Question_Success_Message_Body: labels.Security_Question_Success_Message_Body,
    Security_Question_Continue_Button: labels.Security_Question_Continue_Button,
    Security_Question_Error_Message_Header: labels.Security_Question_Error_Message_Header,
    Security_Question_Error_Message_Body: labels.Security_Question_Error_Message_Body,
    Security_Question_Error_Button: labels.Security_Question_Error_Button,
    authentication_phone_button: labels.Security_phone_call_button,
    authentication_setup_later_button: labels.Security_set_up_later,
    authentication_header: labels.Security_set_up_login,
    authentication_message: labels.Security_set_up_login_message,
    authentication_text_Button: labels.Security_text_message_button,
    Validate_Special_Character_Answer: labels.Validate_Special_Character_Answer,
    Validate_Answer_Field: labels.Validate_Answer_Field,
    Validate_Security_Question: labels.Validate_Security_Question,
    Security_Question_Error_Question: labels.Security_Question_Error_Question,
    Security_Question_Error_Username: labels.Security_Question_Error_Username,
  };

  connectedCallback() {
    window.addEventListener("hashchange", (this._handler = this.handleURLChange.bind(this)));
    this.isLoading = true;
    const params = new URL(location.href).searchParams;
    this.currentRecordId = params.get("userEmail");
    this.secToken = params.get("token");
    window.localStorage.setItem("secToken", this.secToken);
    this.selectedLanguage = params.get("language");
    this.encodedEmailId = `${encodeURIComponent(this.currentRecordId)}`;
    this.hashingEmail = this.encodedEmailId;
    const language = params.get("language");
    this.languageChosen = language != null && language.length > 0 ? language : "en_US";
    this.handleSupportedLanguageDetails();
    this.loadQuestions();
    this.handleMultipleScreens();
    this.loadDropdown = true;
  }

  handleSupportedLanguageDetails() {
    getSupportedLanguageList()
      .then((rows) => {
        if (rows) for (const row of rows) this.languageMap.set(row.Language_Code__c, row);
      })
      .catch(() => {
        this.navigateToUnknownerror();
      });
  }

  // The list of questions, in the page's language.
  loadQuestions() {
    getOktaSecQuestionSettingsByLanguage({ languageCode: this.selectedLanguage })
      .then((rows) => {
        for (const row of rows) this.secQuestionList = [...this.secQuestionList, { label: row.questionText, value: row.questionText }];
        const picked = this.secQuestionList.find((q) => q.value === this.selectedValue);
        this.selectedQuestionLabel = picked ? picked.label : null;
      })
      .catch(() => {
        this.navigateToUnknownerror();
      });
  }

  handleMultipleScreens() {
    const state = hashState();
    if (state == "success" || state == "error") {
      this.secquestionVerify = false;
      this.securityQuestionUpdate = false;
      this.showSuccessMsg = false;
      this.showErrorMsg = false;
      this.showAuthenticationScreen = false;
      this.securityQuestionInitial = true;
      this.handleSecurityProfileChanges();
      if (state == "success") this.showSuccessMsg = true;
      else this.showErrorMsg = true;
      this.isLoading = false;
    } else this.getUserInformationOkta();
  }

  // Reached from My Profile to change how codes are sent: the choice screen, with the site menu.
  handleSecurityProfileChanges() {
    const params = new URL(location.href).searchParams;
    if (params.get("navToProfile") === "true") {
      this.profileScreen = true;
      this.showAuthenticationScreen = true;
      this.secquestionVerify = false;
      this.showSuccessMsg = false;
      this.showErrorMsg = false;
      this.securityQuestionInitial = false;
      this.securityQuestionUpdate = true;
      this.oktaUserId = params.get("id");
    }
  }

  async getUserInformationOkta() {
    try {
      if (this.encodedEmailId == null || this.encodedEmailId.length === 0) return;
      const known = window.sessionStorage.getItem(this.encodedEmailId);
      this.storeCookieToken = window.sessionStorage.getItem(known);
      if (this.storeCookieToken == null || this.storeCookieToken.length === 0) this.redirectToHomePageInactive();
      if (known == null || known.length === 0) {
        const email = await decodeUserEmail({ encodedEmail: this.encodedEmailId, compName: "securityQuestion.js" });
        this.decodedEmail = email;
        window.sessionStorage.setItem(this.encodedEmailId, email);
      } else this.decodedEmail = known;
      const user = await checkSecurityQuestion({ email: this.decodedEmail });
      this.secQuestion = user.securityQuestion;
      this.userId = user.id;
      window.sessionStorage.setItem("userId", this.userId);
      this.securityQuestionValue = user.recoveryQuestionStatus;
      this.uniqueNumber = user.uniqueNumber;
      if (this.secQuestion == "null") {
        this.securityQuestionInitial = true;
        this.securityQuestionUpdate = false;
      } else this.statusCheck();
      this.handleScreens();
      this.isLoading = false;
    } catch (e) {
      this.navigateToUnknownerror();
    }
  }

  handleURLChange() {
    this.isLoading = true;
    this.handleMultipleScreens();
  }

  get showSecQuestionList() {
    return this.secQuestionList;
  }

  get selectedLabel() {
    const picked = this.selectedQuestionLabel;
    return picked === null || picked === "" || picked === undefined ? this.label.Select_a_question : picked;
  }

  handleScreens() {
    const state = hashState();
    this.showAuthenticationScreen = false;
    const here = location.href;
    if (state == "squestion" || state == "mfacheck") {
      this.secquestionVerify = true;
      this.securityQuestionInitial = true;
      this.securityQuestionUpdate = false;
      this.showSuccessMsg = false;
      this.showErrorMsg = false;
      this.selectedValue = "";
      this.answerValue = "";
    } else if (here.includes("set")) {
      this.securityQuestionInitial = true;
      this.securityQuestionUpdate = false;
    } else if (here.includes("update")) {
      this.securityQuestionInitial = false;
      this.secquestionVerify = true;
      this.securityQuestionUpdate = true;
    }
    const params = new URL(here).searchParams;
    if ((params.get("show") === "auth" || state == "auth") && !here.includes("navToProfile")) {
      this.showAuthenticationScreen = true;
      this.secquestionVerify = false;
      this.showSuccessMsg = false;
      this.showErrorMsg = false;
      this.securityQuestionInitial = true;
      this.securityQuestionUpdate = false;
      this.oktaUserId = params.get("id");
    }
    this.handleSecurityProfileChanges();
  }

  disconnectedCallback() {
    window.removeEventListener("hashchange", this._handler);
  }

  renderedCallback() {
    const header = this.template.querySelector(".comp-header");
    if (header != null) document.title = header.innerHTML;
    if (this.runOnce) {
      this.runOnce = false;
      const submit = this.template.querySelector('button[type="submit"]');
      const dropdown = this.template.querySelector('c-enhanced-dropdown[data-id="dropdown"]');
      if (dropdown && typeof dropdown.focusCombobox === "function") setTimeout(() => dropdown.focusCombobox(), 0);
      document.addEventListener("keyup", (event) => {
        if ((event.keyCode === 13 || event.key === "Enter") && submit != null) {
          if (window.sessionStorage.getItem("isModalPopup") === "true") {
            window.sessionStorage.setItem("isModalPopup", false);
            return;
          }
          if (this.skipLinkTriggered) this.skipLinkTriggered = false;
          else submit.click();
        }
      });
      loadStyle(this, resourceUrl.dropdown_ovrrides);
    }
  }

  statusCheck() {
    if (this.securityQuestionValue == null) return;
    if (this.secquestionVerify == true && this.securityQuestionInitial == true && this.securityQuestionValue == true) {
      this.secquestionVerify = true;
      this.securityQuestionUpdate = false;
    } else if (this.secquestionVerify == true && this.securityQuestionUpdate == true && this.securityQuestionValue == true) {
      this.securityQuestionInitial = false;
      this.secquestionVerify = true;
    }
  }

  selectedValueHandler(event) {
    this.selectedValue = event.detail.value;
    this.answerValue = "";
    const picked = this.secQuestionList.find((q) => q.value === this.selectedValue);
    this.selectedQuestionLabel = picked ? picked.label : null;
    this.validateselectedValue();
  }

  handleAnswerChange() {
    this.answerValue = this.template.querySelector("[data-comp=text-input]").value;
    // As on the live page, this strips the pattern's own text, not what it matches.
    const answer = this.answerValue.replaceAll(NOT_PLAIN, "");
    if (answer.match(NOT_PLAIN)) this.showErrorText(this.label.Validate_Special_Character_Answer);
    else if (!answer.trim() || answer.length < this.minlength || answer.length > this.maxlength) this.showErrorText(this.label.Validate_Answer_Field);
    else this.hideErrorText();
  }

  showError(message) {
    this.alertText = message;
    this.questionHasError = true;
    requestAnimationFrame(() => {
      const dropdown = this.template.querySelector('c-enhanced-dropdown[data-id="dropdown"]');
      if (dropdown) dropdown.setErrorState(this.questionHasError);
    });
  }

  hideError() {
    this.questionHasError = false;
    requestAnimationFrame(() => {
      const dropdown = this.template.querySelector('c-enhanced-dropdown[data-id="dropdown"]');
      if (dropdown) dropdown.clearError();
    });
  }

  @api
  focusQuestion() {
    const dropdown = this.template.querySelector('c-enhanced-dropdown[data-id="dropdown"]');
    if (dropdown && typeof dropdown.focusCombobox === "function") setTimeout(() => dropdown.focusCombobox(), 0);
  }

  showErrorText(message) {
    this.template.querySelector(".edd-input").classList.add("edd-input-error");
    this.template.querySelector(".edd-alert-texts").classList.remove("d-none");
    this.alertTextAnswer = message;
    this.answerHasError = true;
  }

  hideErrorText() {
    this.template.querySelector(".edd-input").classList.remove("edd-input-error");
    this.template.querySelector(".edd-alert-texts").classList.add("d-none");
    this.answerHasError = false;
  }

  @api
  focusAnswer() {
    this.template.querySelector("[data-comp=text-input]")?.focus();
  }

  // What the sign-in service says about a refused answer, shown beside the field.
  showRefusal(answer) {
    const errors = JSON.parse(JSON.stringify(answer.errorBody));
    if (errors.length === 0) return false;
    if (errors[0].errorSummary.includes(WEAK_ANSWER)) this.showErrorText(this.label.Security_Question_Error_Question);
    else if (errors[0].errorSummary.includes(ANSWER_IS_USERNAME)) this.showErrorText(this.label.Security_Question_Error_Username);
    this.focusOnFirstErrorField();
    return true;
  }

  async handleSubmit() {
    if (hashState() === "updateSec" && (await this.guestUserCheck())) {
      this.redirectToHomePageInactive();
      return;
    }
    const field = this.template.querySelector("[data-comp=text-input]");
    if (this.template.querySelector('c-enhanced-dropdown[data-id="dropdown"]')) this.validateselectedValue();
    if (field) this.validatetextValue();
    const question = this.selectedValue;
    const answer = field.value != null && field.value.length > 0 ? field.value : this.answerValue;
    const stripped = answer.replaceAll(NOT_PLAIN, "");
    this.focusOnFirstErrorField();
    if (question == null || question.length === 0) return;
    if (answer == null || answer.length === 0 || answer.length > this.maxlength || !answer.trim() || answer.length < this.minlength || stripped.match(NOT_PLAIN)) return;

    const noSession = () => this.storeCookieToken == null || this.storeCookieToken.length === 0;
    if (this.securityQuestionUpdate == true) {
      this.isLoading = true;
      if (noSession()) this.redirectToHomePageInactive();
      decodePassword({ encodedPassword: window.localStorage.getItem("updatePassword"), compName: "securityQuestionUpdate" }).then((password) => {
        if (password == "Error") {
          this.navigateToUnknownerror();
          return;
        }
        changeSecurityQuestion({ password, userId: this.hashingEmail, question, answer, uniqueNumber: this.uniqueNumber })
          .then((r) => {
            this.isLoading = false;
            if (r.status == "success") {
              this.question = r.securityQuestion;
              this.dispatchEvent(new CustomEvent("change", { detail: { id: this.userId, update: true, question: this.question } }));
            } else this.showRefusal(r);
          })
          .catch(() => {
            this.navigateToUnknownerror();
          });
      });
      return;
    }

    this.isLoading = true;
    if (noSession()) this.redirectToHomePageInactive();
    if (this.secToken === undefined) this.secToken = window.localStorage.getItem("secToken");
    if (hashState() == "mfacheck") {
      // Reached straight from login, with no code step: save, then go on to the site.
      this.sessionToken = new URL(location.href).searchParams.get("sessionToken");
      const sessionToken = window.localStorage.getItem("sessionToken");
      enrollSecurityQuestion({ userId: this.hashingEmail, question, answer, token: this.secToken })
        .then((r) => {
          if (r.status == "success") {
            this.mfaToken = r.mfaToken;
            window.localStorage.setItem("mfaToken", this.mfaToken);
            this.oktaUserId = r.id;
            window.localStorage.setItem("mfadisabled", true);
            window.localStorage.setItem("sessionLanguage", this.sessionLanguage());
            homePageRedirection({ sessionToken, userId: this.userId })
              .then((url) => {
                if (url.includes("sessionToken")) openSitePage(url);
                else this.navigateToUnknownerror();
              })
              .catch(() => {
                this.navigateToUnknownerror();
              });
          } else if (!this.showRefusal(r)) {
            this.secquestionVerify = false;
            this.isLoading = false;
          }
        })
        .catch(() => {
          this.navigateToUnknownerror();
        });
      return;
    }
    enrollSecurityQuestion({ userId: this.hashingEmail, question, answer, token: this.secToken })
      .then((r) => {
        if (r.status == "success") {
          this.mfaToken = r.mfaToken;
          window.localStorage.setItem("mfaToken", this.mfaToken);
          this.oktaUserId = r.id;
          this.securityQuestionInitial = true;
          this.showSuccessMsg = true;
          this.secquestionVerify = false;
          location.assign("#success");
        } else if (!this.showRefusal(r)) this.secquestionVerify = false;
        this.isLoading = false;
      })
      .catch(() => {
        this.navigateToUnknownerror();
      });
  }

  sessionLanguage() {
    const row = this.languageMap.get(new URL(location.href).searchParams.get("language"));
    return row != null && row != "undefined" && row.Session_Language__c != null ? row.Session_Language__c : "en-US";
  }

  validateselectedValue() {
    if (this.selectedValue == null || this.selectedValue == "") this.showError(this.label.Validate_Security_Question);
    else this.hideError();
  }

  validatetextValue() {
    this.answerValue = this.template.querySelector("[data-comp=text-input]").value;
    if (this.answerValue == null || this.answerValue == "") this.showErrorText(this.label.Validate_Answer_Field);
    else this.handleAnswerChange();
  }

  focusOnFirstErrorField() {
    let first = null;
    const dropdown = this.template.querySelector('c-enhanced-dropdown[data-id="dropdown"]');
    const field = this.template.querySelector("[data-comp=text-input]");
    if (this.questionHasError && dropdown) {
      first = dropdown;
      if (typeof dropdown.focusCombobox === "function") setTimeout(() => dropdown.focusCombobox(), 0);
    } else if (this.answerHasError && field) first = field;
    if (first) {
      first.scrollIntoView({ behavior: "smooth", block: "center" });
      first.focus();
    }
  }

  // An account that already gets codes by text or call skips the choice of how to get them.
  continueButtonClicked() {
    const enrolled = window.localStorage.getItem("enrolledFactor");
    if (enrolled != null && enrolled.length > 0) this.navigateToHome();
    else {
      this.showSuccessMsg = false;
      this.showAuthenticationScreen = true;
      location.assign("#auth");
    }
  }

  backtoSecQuestion() {
    openSitePage("/s/securityquestion?language=" + this.languageChosen + "&userEmail=" + this.hashingEmail + "#squestion");
  }

  goEnroll(kind) {
    const oldFactor = new URL(location.href).searchParams.get("oldFactorEnrolled");
    if (this.mfaToken === undefined) this.mfaToken = window.localStorage.getItem("mfaToken");
    const base = "/s/enrollmfa?language=" + this.languageChosen + "&enroll=" + kind + "&userEmail=" + this.hashingEmail;
    openSitePage(this.profileScreen ? base + "&navToProfile=true&oldFactorEnrolled=" + oldFactor : base + "&token=" + this.mfaToken);
  }

  textButtonClicked() {
    this.goEnroll("text");
  }

  phoneButtonClicked() {
    this.goEnroll("phone");
  }

  navigateToHome() {
    this.isLoading = true;
    if (this.profileScreen) {
      let back = "&navToProfile=true";
      const oldFactor = new URL(location.href).searchParams.get("oldFactorEnrolled");
      if (oldFactor != null && oldFactor.length > 0) {
        const had = oldFactor.split("_");
        if (!had.includes(this.label.authentication_phone_button) && !had.includes(this.label.authentication_text_Button)) back = "";
      }
      openSitePage("/s/scpprofile?language=" + this.languageChosen + "&userEmail=" + this.hashingEmail + back);
      return;
    }
    if (this.userId == null) this.userId = window.sessionStorage.getItem("userId");
    window.localStorage.setItem("sessionLanguage", this.sessionLanguage());
    homePageRedirection({ sessionToken: window.localStorage.getItem("sessionStorage"), userId: this.userId })
      .then((url) => {
        const expires = window.localStorage.getItem("expirationTime");
        if (new Date(expires) - new Date() > 0 && url.includes("sessionToken")) openSitePage(url);
        else this.navigateToUnknownerror();
      })
      .catch(() => {
        this.showError = true;
      });
  }

  navigateToUnknownerror() {
    openSitePage("/s/unknown-error?language=" + this.languageChosen);
  }

  handleModal(event) {
    event.preventDefault();
    event.stopPropagation();
    this.isModalActive = event.detail;
    window.sessionStorage.setItem("isModalPopup", true);
  }

  handleSkipLink() {
    this.skipLinkTriggered = true;
    this.template.querySelector(".main-content").scrollIntoView({ behavior: "smooth" });
    if (this.secquestionVerify) {
      const header = this.template.querySelector('h1[data-id="skip-content"]');
      if (header === null) return;
      header.focus();
    } else this.template.querySelector("c-message").focusHeader();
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
}
