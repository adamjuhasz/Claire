import { LightningElement, track } from "lwc";
import { openSitePage } from "c/nav";
import { findFactor, mfaChallenge, getUserId, decodeUserEmail } from "c/api";

/**
 * The login check page. It has two screens under one address: "Protect Your
 * Account", which sends the code, and the code screen, shown once the address
 * hash names a state (#code, #expired).
 */
export default class MfaChallenge extends LightningElement {
  @track screens = { factorTypeScreen: { isActive: false }, factorChallenge: { isActive: false } };
  factor;
  factorid;
  passcodescreen;
  invalid;
  expire;
  hashingEmail;
  userId;
  decodedEmail;
  showError;
  cardType;
  _handler;
  isModalActive = false;
  showSpinner = false;
  languageChosen;
  factorChallengeDetail = {};
  // Set while the profile page sends the visitor through here and straight back.
  showTemplate = window.localStorage.getItem("redirectToProfile");

  connectedCallback() {
    this.invokeInit();
  }

  async invokeInit() {
    const cameFrom = window.localStorage.getItem("back_screen");
    if (cameFrom != null && cameFrom.length > 0) window.history.forward();
    if (this.showTemplate) {
      const profile = window.localStorage.getItem("profilePage");
      window.localStorage.removeItem("redirectToProfile");
      window.localStorage.removeItem("profilePage");
      window.open(profile, "_self");
    }
    window.addEventListener("hashchange", (this._handler = this.handleURLChange.bind(this)));
    const params = new URL(location.href).searchParams;
    const hash = `${encodeURIComponent(params.get("userEmail"))}`;
    this.hashingEmail = hash;
    if (hash == null || hash.length === 0) return;
    const language = params.get("language");
    this.languageChosen = language != null && language.length > 0 ? language : "en_US";
    const known = window.sessionStorage.getItem(hash);
    if (known != null && known.length > 0) {
      this.decodedEmail = known;
      this.getOktaUserDetail(this.decodedEmail);
    } else {
      try {
        const email = await decodeUserEmail({ encodedEmail: hash, compName: "mfaChallenge.js" });
        const user = await getUserId({ email });
        this.decodedEmail = email;
        window.sessionStorage.setItem(hash, email);
        this.userId = user.id;
        this.handleScreens();
      } catch (e) {
        this.handleUnknowError();
      }
    }
  }

  getOktaUserDetail(email) {
    getUserId({ email })
      .then((user) => {
        this.userId = user.id;
        this.handleScreens();
      })
      .catch(() => {
        this.cardType = "error";
        this.handleUnknowError();
      });
  }

  handleURLChange() {
    this.handleScreens();
    const codeScreen = this.template.querySelector("c-mfa-factor-challenge");
    if (codeScreen) codeScreen.handleInit();
  }

  handleScreens() {
    const factorId = window.localStorage.getItem("factorid");
    const factor = window.localStorage.getItem("factor");
    const detail = JSON.parse(window.localStorage.getItem("factordetail"));
    if (factorId != null && factorId.length > 0) {
      this.factorId = factorId;
      this.factor = factor;
      this.factorChallengeDetail = detail;
      this.stateToken = this.factorChallengeDetail.stateToken;
      const state = (location.hash || "").replace(/^#/, "").split("&")[0];
      if (state == null || state.length === 0) this.handleScreenSelection("factorTypeScreen");
      else {
        this.handleScreenSelection("factorChallenge");
        location.hash = encodeURIComponent(state);
      }
    } else this.handleScreenSelection("factorTypeScreen");
  }

  disconnectedCallback() {
    window.removeEventListener("hashchange", this._handler);
  }

  showCodeScreen(detail) {
    this.factorChallengeDetail = { ...detail };
    this.passcodescreen = true;
    this.invalid = false;
    this.expire = false;
    this.handleScreenSelection("factorChallenge");
    location.assign("#code");
  }

  handlefactorType(event) {
    this.factor = event.detail.factor;
    this.factorid = event.detail.id;
    this.stateToken = event.detail.factorChallenge.stateToken;
    this.showCodeScreen(event.detail.factorChallenge);
    this.showSpinner = false;
  }

  handleNewCode(event) {
    this.factor = event.detail.factortype;
    this.factorid = event.detail.factorId;
    this.stateToken = event.detail.stateToken;
    this.newChallengeFactor();
  }

  newChallengeFactor() {
    mfaChallenge({ stateToken: this.stateToken, factorId: this.factorid })
      .then((r) => {
        this.factor = r.factorType;
        this.showCodeScreen(r);
      })
      .catch(() => {
        this.cardType = "error";
        this.handleUnknowError();
      });
  }

  newEmailChallengeFactor() {
    let factorId;
    findFactor({ userId: this.hashingEmail }).then((found) => {
      if (found && found.defaultFactorId && found.defaultFactorId.length > 0) {
        this.factorid = found.defaultFactorId;
        this.factor = found.defaultFactorType;
        factorId = found.defaultFactorId;
      }
      mfaChallenge({ stateToken: this.stateToken, factorId })
        .then((r) => {
          this.factor = r.factorType;
          this.showCodeScreen(r);
        })
        .catch(() => {
          this.cardType = "error";
          this.handleUnknowError();
        });
    });
  }

  handleScreenSelection(name) {
    const next = {};
    for (const key of Object.keys(this.screens)) next[key] = { ...this.screens[key], isActive: false };
    this.screens = next;
    this.screens[name].isActive = true;
  }

  redirectToLogin() {
    openSitePage("/s/scplogin?language=" + this.languageChosen);
  }

  handleUnknowError() {
    openSitePage("/s/unknown-error?language=" + this.languageChosen);
  }

  handleModal(event) {
    event.preventDefault();
    event.stopPropagation();
    this.isModalActive = event.detail;
    window.sessionStorage.setItem("isModalPopup", true);
  }

  handleSkipLink() {
    this.template.querySelector(".main-content").scrollIntoView({ behavior: "smooth" });
    if (this.screens.factorTypeScreen.isActive) this.template.querySelector("c-mfa-challenge-factor-type").focusHeader();
    else if (this.screens.factorChallenge.isActive) this.template.querySelector("c-mfa-factor-challenge").focusHeader();
  }
}
