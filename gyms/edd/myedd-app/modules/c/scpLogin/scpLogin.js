import { LightningElement } from "lwc";
import labels from "c/labels";
import { openSitePage } from "c/nav";
import { resourceUrl } from "lightning/platformResourceLoader";
import {
  dologin,
  getExpiryDate,
  decodeUserEmail,
  homePageRedirection,
  byPassGmailValidation,
  closeSessionWithId,
  getSupportedLanguageList,
  encodePassword,
} from "c/api";

const empty = (v) => v == null || v === "" || v === "undefined";

export default class ScpLogin extends LightningElement {
  value = "";
  passwordValue = "";
  emailAlertText;
  booleanFalse = false;
  booleanTrue = true;
  showError = false;
  cardType;
  cardTypeExp;
  cardMessageExp;
  showLogin = true;
  showRegistration = false;
  showExpiryMsg = false;
  showSuccess = false;
  showExpired = false;
  showAlreadyRegister = false;
  languageChosen;
  runOnce = true;
  currentRecordId;
  decodedEmail;
  showSystemMaintenance = false;
  systemOutage;
  userEmailsToTrack;
  uniqueId;
  isModalActive = false;
  authenticationFailedRecovery = "Authentication failed";
  skipLinkTriggered;
  scrollingToCard = false;
  // The live page reads this name in two links but never sets it, so they show no text.
  displayLanguage;

  label = {
    Email: labels.Email,
    Password: labels.Password,
    Login: labels.Login,
    Forgot_your_password: labels.Forgot_your_password,
    Don_t_have_an_account: labels.Don_t_have_an_account,
    Create_Account: labels.Create_Account,
    English_Chosen: labels.English_Chosen,
    Spanish_Chosen: labels.Spanish_Chosen,
    Welcome_Message: labels.Welcome_Message,
    Benefits_Portal: labels.Benefits_Portal,
    ExpHeader: labels.Registration_Expired_Header,
    ExpMsg: labels.Registration_Expired,
    successMsg: labels.Registration_Success,
    successHeader: labels.Registration_Success_Header,
    expiredHeader: labels.Registration_Expired_Note_Header,
    expiredMsg: labels.Registration_Expired_Note,
    alreadyRegMsg: labels.Registration_Registered,
    alreadyRegHeader: labels.Registration_Registered_Header,
    Invalid_Login_Error_Note: labels.Invalid_Login_Error_Note,
    Login_Failed_Header: labels.Login_Failed_Header,
    Security_Question_Error_Message_Header: labels.Security_Question_Error_Message_Header,
    registration_failure_card: labels.registration_failure_card,
    Exp_Email_Confirmation_Email_Expired: labels.Exp_Email_Confirmation_Email_Expired,
    myEDDMaintenance: labels.myEDDMaintenance,
    myEDDMaintenance_Content: labels.myEDDMaintenance_Content,
  };
  loginleftimg = resourceUrl.ca_images_login + "/myEDD_Homepage_1.jpg";
  whiteSwoosh = resourceUrl.ca_images_login + "/myEDD_WhiteSwoosh.svg";
  languageMap = new Map();

  get loginBgClass() {
    return this.showLogin ? "login-bg main-content" : "login-bg-non main-content";
  }

  navigateToURL(href) {
    const url = new URL(href, window.location.origin);
    window.open(url.pathname + url.search + url.hash, "_self");
  }

  async connectedCallback() {
    this.resetLocalStorage();
    // The outage setting arrives on its own, as a wired record does on the live page.
    byPassGmailValidation()
      .then((data) => this.wiredSystemMaintenance({ data }))
      .catch(() => {});

    const here = new URL(window.location.href);
    const params = here.searchParams;
    const redirectUrl = params.get("redirectUrl");
    if (redirectUrl != null && redirectUrl.length > 0) window.localStorage.setItem("redirectUrl", redirectUrl);
    if (here.toString().includes("idflag")) window.localStorage.setItem("checkST", true);
    const language = params.get("language");
    if (language == null || language.length === 0) {
      here.searchParams.set("language", "en_US");
      this.navigateToURL(here.href);
    }
    this.languageChosen = language != null && language.length > 0 ? language : "en_US";
    this.handleSupportedLanguageDetails();

    switch (params.get("RegStatus")) {
      case "Expired":
        this.showLogin = false;
        this.cardType = "error";
        this.showExpired = true;
        this.showRegistration = true;
        break;
      case "Success":
        this.showLogin = true;
        this.cardType = "success";
        this.showSuccess = true;
        break;
      case "Register":
        this.cardType = "success";
        this.showAlreadyRegister = true;
        this.showLogin = true;
        break;
      case "Error": {
        this.showLogin = false;
        this.userEmail = params.get("userEmail");
        this.currentRecordId = `${encodeURIComponent(this.userEmail)}`;
        const kept = window.sessionStorage.getItem(this.currentRecordId);
        if (kept == null || kept.length === 0) {
          const email = await decodeUserEmail({ encodedEmail: this.currentRecordId, compName: "scpLogin.js" });
          this.decodedEmail = email;
          window.sessionStorage.setItem(this.currentRecordId, email);
        } else this.decodedEmail = kept;
        this.languageChosen = params.get("language");
        getExpiryDate({ userEmail: this.decodedEmail, language: this.languageChosen }).then((message) => {
          this.cardMessageExp = message;
        });
        this.showExpiryMsg = true;
        this.cardTypeExp = "warning";
        break;
      }
      default:
    }

    const navigation = window.performance.getEntriesByType("navigation")[0];
    if (navigation && navigation.type === "reload") this.handleRefresh();
    this.backRefreshHandler = this.handleBackRefresh.bind(this);
    window.addEventListener("hashchange", this.backRefreshHandler);
  }

  handleBackRefresh() {
    const hash = (window.location.hash || "").replace(/^#/, "").split("&")[0];
    const status = new URL(window.location.href).searchParams.get("RegStatus");
    this.showLogin = true;
    this.showSuccess = false;
    this.showExpired = false;
    this.showAlreadyRegister = false;
    this.showError = false;
    if (hash === "invalid") {
      this.cardType = "error";
      this.showError = true;
    } else if (status === "Success") {
      this.cardType = "success";
      this.showSuccess = true;
    } else if (status === "Register") {
      this.cardType = "success";
      this.showAlreadyRegister = true;
    }
  }

  // A reload drops the "confirmed" notice from the address and from the page.
  handleRefresh() {
    const here = new URL(window.location.href);
    const status = here.searchParams.get("RegStatus");
    if (status !== "Success" && status !== "Register") return;
    here.searchParams.delete("RegStatus");
    window.history.replaceState({}, "", here.href);
    this.showLogin = true;
    this.showSuccess = false;
    this.showExpired = false;
    this.showAlreadyRegister = false;
    this.showError = false;
  }

  renderedCallback() {
    // The tab is named after the page heading on every render.
    const heading = this.template.querySelector(".comp-header");
    if (heading != null) document.title = heading.innerHTML;
    if (this.runOnce) {
      this.runOnce = false;
      const submit = this.template.querySelector('button[type="submit"]');
      const email = this.template.querySelector("c-input-email");
      if (email != null) email.focusInput();
      // Enter anywhere on the page presses Log In.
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
    }
    if (this.showError || this.showSystemMaintenance) this.focusOnStatusCard();
  }

  wiredSystemMaintenance({ data }) {
    if (!data) return;
    this.systemOutage = data;
    if (data.UserEmails_To_Exempt_from_Outage__c != null) this.userEmailsToTrack = data.UserEmails_To_Exempt_from_Outage__c.split(",");
  }

  /** An exempt email turns the outage off for this visit. */
  liftOutageFor(email) {
    if (this.systemOutage.Is_System_Outage__c && this.userEmailsToTrack != null && this.userEmailsToTrack.includes(email)) {
      this.systemOutage = { ...this.systemOutage, Is_System_Outage__c: false };
    }
  }

  showMaintenance() {
    this.cardType = "error";
    this.showSystemMaintenance = true;
    this.focusOnStatusCard();
  }

  // Create Account.
  handleSubmit(e) {
    if (e) e.preventDefault();
    if (!this.showRegistration) this.liftOutageFor(this.template.querySelector("c-input-email").value);
    if (this.systemOutage.Is_System_Outage__c) this.showMaintenance();
    else openSitePage("/s/scpregistration?language=" + this.languageChosen);
  }

  handleChange(e) {
    this.showError = false;
    if (e.detail.name === "email") this.value = e.detail.emailFieldValue;
    if (e.detail.name === "Login password") this.passwordValue = e.detail.userPassword;
  }

  showLoginFailed() {
    this.cardType = "error";
    this.showSuccess = false;
    this.showExpired = false;
    this.showAlreadyRegister = false;
    this.showError = true;
    window.location.assign("#invalid");
  }

  handleLogin() {
    this.showError = false;
    const email = this.template.querySelector("c-input-email").value;
    const field = this.template.querySelector("c-input-password").value;
    const password = field != null && field.length > 0 ? field : this.passwordValue;

    // A missing email or password is a failed login, with no message on the field.
    if (empty(email) || empty(password)) {
      if (this.systemOutage.Is_System_Outage__c) return void this.showMaintenance();
      this.showLoginFailed();
      this.showSystemMaintenance = false;
      return void this.focusOnStatusCard();
    }
    this.liftOutageFor(email);
    if (this.systemOutage.Is_System_Outage__c) return void this.showMaintenance();

    let deviceToken = this.getCookie("deviceToken");
    encodePassword({ userPassword: password }).then((encoded) => {
      if (encoded !== "Error") window.localStorage.setItem("oldPassword", encoded);
    });
    if (deviceToken == null || deviceToken === "" || deviceToken.length === 0) {
      const made = crypto.randomUUID().replaceAll("-", "");
      const expires = new Date();
      expires.setFullYear(expires.getFullYear() + 1);
      document.cookie = "deviceToken=" + made + ";expires=" + expires.toUTCString() + ";path=/;secure;SameSite;";
      deviceToken = made;
    }

    dologin({ username: email, password, deviceToken })
      .then((r) => {
        if (r?.hashEmail) window.sessionStorage.setItem(r.hashEmail, email);
        if (r.status === "SUCCESS" && r.sessionToken != null && r.sessionToken.length > 0) {
          if (r.defaultLanguage != null && r.defaultLanguage.length > 0) this.languageChosen = r.defaultLanguage;
          window.sessionStorage.setItem(email, r.sessionToken);
          window.localStorage.setItem("sessionToken", r.sessionToken);
          window.localStorage.setItem("oktaUserId", r.oktaUserId);
          window.localStorage.setItem("hashEmail", r.hashEmail);
          const redirectUrl = window.localStorage.getItem("redirectUrl");
          if (redirectUrl != null && redirectUrl.length > 0) {
            this.handleHomePageRedirection(r.sessionToken, r.oktaUserId, null);
          } else if (r.secQuestion === true) {
            this.handleHomePageRedirection(r.sessionToken, r.oktaUserId, this.languageChosen);
          } else {
            openSitePage(
              "/s/securityquestion?language=" + this.languageChosen + "&userEmail=" + r.hashEmail + "&sessionToken=" + r.sessionToken + "&token=" + r.securityQuestionToken + "#mfacheck",
            );
          }
        } else if (r.status === "MFA_REQUIRED") {
          if (r.defaultLanguage != null && r.defaultLanguage.length > 0) this.languageChosen = r.defaultLanguage;
          window.localStorage.setItem("securityQuestion", r.secQuestion);
          this.navigateToMFAChallenge(r.hashEmail, r.stateToken);
        } else if (r.status === "LOCKED_OUT" || (r?.errorSummary?.includes(this.authenticationFailedRecovery) && r?.recovery)) {
          this.resetLocalStorage();
          window.sessionStorage.setItem(r.hashEmail, email);
          this.navigateToAccountLocked(r.hashEmail);
        } else if (r.status === "PASSWORD_EXPIRED") {
          if (r.defaultLanguage != null && r.defaultLanguage.length > 0) this.languageChosen = r.defaultLanguage;
          this.navigateToPasswordExpired(r.hashEmail, r.stateToken);
        } else if (r.status === "IN_MAINTENANCE_MODE") {
          this.cardType = "error";
          this.showSystemMaintenance = true;
        }
      })
      .catch(() => {
        // The login call errors when the email and password do not match an account.
        this.showLoginFailed();
        this.focusOnStatusCard();
      });
  }

  /** Scroll to the status card, focus it, and read it out. */
  focusOnStatusCard() {
    if (this.scrollingToCard) return;
    this.scrollingToCard = true;
    const announcer = this.template.querySelector('[data-id="srAnnouncer"]');
    if (!announcer) {
      this.scrollingToCard = false;
      return;
    }
    let cards = [];
    let header = "";
    let body = "";
    if (this.showError) {
      cards = Array.from(this.template.querySelectorAll('[data-id="errorCard"]'));
      header = this.label.Login_Failed_Header;
      body = this.label.Invalid_Login_Error_Note;
    } else if (this.showSystemMaintenance) {
      cards = Array.from(this.template.querySelectorAll('[data-id="systemMaintCard"]'));
      header = this.label.myEDDMaintenance;
      body = this.label.myEDDMaintenance_Content;
    }
    const card = cards.find((c) => c.offsetHeight > 0);
    if (!card) {
      requestAnimationFrame(() => {
        this.scrollingToCard = false;
        this.focusOnStatusCard();
      });
      return;
    }
    const top = (window.pageYOffset || document.documentElement.scrollTop) + card.getBoundingClientRect().top - 70;
    window.scrollTo({ top, behavior: "smooth" });
    setTimeout(() => {
      card.setAttribute("tabindex", "-1");
      card.focus({ preventScroll: true });
      setTimeout(() => {
        announcer.textContent = "";
        setTimeout(() => {
          announcer.textContent = `${header}. ${body}`;
        }, 150);
      }, 50);
      this.scrollingToCard = false;
    }, 600);
  }

  navigateToMFAChallenge(hashEmail, stateToken) {
    window.localStorage.removeItem("factorid");
    window.localStorage.removeItem("factor");
    window.localStorage.removeItem("factordetail");
    openSitePage("/s/scpmfachallenge?language=" + this.languageChosen + "&stateToken=" + stateToken + "&userEmail=" + hashEmail);
  }
  navigateToAccountLocked(hashEmail) {
    openSitePage("/s/scpaccountlocked?language=" + this.languageChosen + "&userEmail=" + hashEmail);
  }
  navigateToPasswordExpired(hashEmail, stateToken) {
    openSitePage("/s/scppasswordexpired?language=" + this.languageChosen + "&statetoken=" + stateToken + "&userEmail=" + hashEmail);
  }
  navigateToMFASecurityQuestion(hashEmail) {
    openSitePage("/s/securityquestion?language=" + this.languageChosen + "&userEmail=" + hashEmail);
  }

  getCookie(name) {
    const prefix = name + "=";
    for (let part of decodeURIComponent(document.cookie).split(";")) {
      while (part.charAt(0) === " ") part = part.substring(1);
      if (part.indexOf(prefix) === 0) return part.substring(prefix.length, part.length);
    }
    return "";
  }

  handleForgotPasswordPage() {
    this.liftOutageFor(this.template.querySelector("c-input-email").value);
    if (this.systemOutage.Is_System_Outage__c) this.showMaintenance();
    else openSitePage("/s/scpforgotpassword?language=" + this.languageChosen);
  }

  handleSupportedLanguageDetails() {
    getSupportedLanguageList()
      .then((rows) => {
        if (rows) for (const row of rows) this.languageMap.set(row.Language_Code__c, row);
      })
      .catch(() => {});
  }

  handleHomePageRedirection(sessionToken, userId, language) {
    const code = language != null && language.length > 0 ? language : new URL(window.location.href).searchParams.get("language");
    let sessionLanguage = "en-US";
    const row = this.languageMap.get(code);
    if (row != null && row !== "undefined" && row.Session_Language__c != null) sessionLanguage = row.Session_Language__c;
    window.localStorage.setItem("sessionLanguage", sessionLanguage);
    homePageRedirection({ sessionToken, userId })
      .then((url) => openSitePage(url))
      .catch(() => {
        this.showAlreadyRegister = false;
        this.showSuccess = false;
      });
  }

  resetLocalStorage() {
    window.localStorage.clear();
    window.sessionStorage.clear();
  }

  makeUserSessionOut() {
    closeSessionWithId({ uniqueNumber: this.uniqueId })
      .then((r) => {
        if (r && r.logoutViaSLO === true) openSitePage(r.logoutURL);
        else this.resetLocalStorage();
      })
      .catch(() => this.resetLocalStorage());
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
}
