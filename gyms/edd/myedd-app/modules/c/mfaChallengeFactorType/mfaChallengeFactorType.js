import { LightningElement, api } from "lwc";
import labels from "c/labels";
import { openSitePage } from "c/nav";
import { findFactor, mfaChallenge } from "c/api";

/** "Protect Your Account": names how the code will be sent and sends it on request. */
export default class MfaChallengeFactorType extends LightningElement {
  @api userId;
  @api decodedEmail;
  @api showSpinner = false;

  factor;
  activationToken;
  factorIdVerify;
  stateToken;
  factorType;
  factorId;
  cardType;
  factorChallengeDetail = {};
  languageChosen;
  label = {
    Protect_voice_call_button: labels.Protect_voice_call_button,
    Protect_Email_Button: labels.Protect_Email_Button,
    Protect_Factor_Text: labels.Protect_Factor_Text,
    Protect_EmailFactor_Subtitle: labels.Protect_EmailFactor_Subtitle,
    Protect_VoiceFactor_Subtitle: labels.Protect_VoiceFactor_Subtitle,
    Protect_Factor_Email: labels.Protect_Factor_Email,
    Protect_Factor_Subtitle: labels.Protect_Factor_Subtitle,
    Protect_Your_Account: labels.Protect_Your_Account,
    SessionTimeOutCheck: labels.SessionTimeOut,
  };
  // The sign-in service refuses a new code this soon after the last one.
  thirtySecondsErrorMessageFromOKTA = "Please wait 30 seconds before trying again";
  fiveSecondsErrorMessageFromOKTA = "Please wait 5 seconds before trying again";

  get isEmailFactor() {
    return this.factor && this.factor === "email";
  }
  get isSMSFactor() {
    return this.factor && this.factor === "sms";
  }
  get isVoiceFactor() {
    return this.factor && this.factor === "call";
  }
  get isVoiceOrSMSFactor() {
    return (this.factor && this.factor === "sms") || (this.factor && this.factor === "call");
  }

  connectedCallback() {
    const params = new URL(location.href).searchParams;
    this.currentRecordId = params.get("userEmail");
    this.stateToken = params.get("stateToken");
    this.encodedEmailId = `${encodeURIComponent(this.currentRecordId)}`;
    window.localStorage.setItem("hashEmail", this.encodedEmailId);
    const language = params.get("language");
    this.languageChosen = language != null && language.length > 0 ? language : "en_US";
    if (this.encodedEmailId != null && this.encodedEmailId.length > 0) {
      this.showSpinner = true;
      findFactor({ userId: this.encodedEmailId })
        .then((r) => {
          if (r) {
            if (r.enrolledFactorId && r.enrolledFactorId.length > 0) {
              this.factorId = r.enrolledFactorId;
              this.factor = r.enrolledFactorType;
              window.localStorage.setItem("enrolledFactor", r.enrolledFactorId);
            } else if (r.defaultFactorId && r.defaultFactorId.length > 0) {
              this.factorId = r.defaultFactorId;
              this.factor = r.defaultFactorType;
            }
          }
          this.showSpinner = false;
        })
        .catch(() => {
          this.cardType = "error";
          this.handleUnknowError();
          this.showSpinner = false;
        });
    }
  }

  renderedCallback() {
    const header = this.template.querySelector(".comp-header");
    if (header != null) document.title = header.innerHTML;
  }

  announce(detail) {
    this.dispatchEvent(new CustomEvent("factortype", { detail: { factor: detail.factorType, id: detail.factorId, factorChallenge: detail } }));
  }

  handleAllFactors() {
    window.localStorage.setItem("factorid", this.factorId);
    this.showSpinner = true;
    mfaChallenge({ stateToken: this.stateToken, factorId: this.factorId })
      .then((r) => {
        if (r.status == "MFA_CHALLENGE") {
          this.factor = r.factorType;
          this.factorChallengeDetail = { ...r };
          window.localStorage.setItem("factor", this.factor);
          window.localStorage.setItem("factordetail", JSON.stringify(this.factorChallengeDetail));
          this.announce(this.factorChallengeDetail);
          window.sessionStorage.setItem("requestStartTime", new Date());
        } else if (r.status.includes(this.label.SessionTimeOutCheck)) this.navigateToSessionTimeout();
        else if (r.status.includes(this.thirtySecondsErrorMessageFromOKTA) || r.status.includes(this.fiveSecondsErrorMessageFromOKTA)) {
          // A code went out moments ago: go on to the code screen with what was sent.
          this.factorId = window.localStorage.getItem("factorid");
          this.factor = window.localStorage.getItem("factor");
          this.factorChallengeDetail = JSON.parse(window.localStorage.getItem("factordetail"));
          this.announce(this.factorChallengeDetail);
        } else this.handleUnknowError();
      })
      .catch(() => {
        this.cardType = "error";
        this.handleUnknowError();
        this.showSpinner = false;
      });
  }

  handleEmailFactors() {
    this.showSpinner = true;
    findFactor({ userId: this.encodedEmailId })
      .then((found) => {
        if (found && found.defaultFactorId && found.defaultFactorId.length > 0) {
          this.factorId = found.defaultFactorId;
          this.factor = found.defaultFactorType;
          this.factorIdVerify = found.defaultFactorId;
        }
        window.localStorage.setItem("factorid", this.factorIdVerify);
        mfaChallenge({ stateToken: this.stateToken, factorId: this.factorIdVerify })
          .then((r) => {
            if (r.status.includes(this.label.SessionTimeOutCheck)) this.navigateToSessionTimeout();
            else {
              this.factor = r.factorType;
              this.factorChallengeDetail = { ...r };
              window.localStorage.setItem("factor", this.factor);
              window.localStorage.setItem("factordetail", JSON.stringify(this.factorChallengeDetail));
              this.announce(this.factorChallengeDetail);
            }
          })
          .catch(() => {
            this.cardType = "error";
            this.showSpinner = false;
            this.handleUnknowError();
          });
      })
      .catch(() => {
        this.cardType = "error";
        this.handleUnknowError();
        this.showSpinner = false;
      });
  }

  handleUnknowError() {
    openSitePage("/s/unknown-error?language=" + this.languageChosen);
  }

  navigateToSessionTimeout() {
    openSitePage("/s/scpsessiontimeout?language=" + this.languageChosen);
  }

  @api
  focusHeader() {
    const header = this.template.querySelector('h1[data-id="skip-content"]');
    if (header !== null) header.focus();
  }
}
