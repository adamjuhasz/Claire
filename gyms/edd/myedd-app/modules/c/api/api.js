// The transport the components use to reach the gym backend. The live components
// call Salesforce Apex methods; the gym answers the same method names over fetch,
// so the component code keeps the real shape. Build-time import only: nothing here
// shows up in the DOM.
async function call(method, params) {
  const res = await fetch("/myedd/apex/" + method, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(params || {}),
    credentials: "same-origin",
  });
  if (!res.ok) throw new Error("apex " + method + " -> " + res.status);
  return res.json();
}

export const dologin = (p) => call("SelfRegistration.dologin", p);
export const getSupportedLanguageList = () => call("SelfRegistration.getSupportedLanguageList", {});
export const sessionTimerDetails = (p) => call("SelfRegistration.sessionTimerDetails", p);
export const getBannerDetails = () => call("BannerController.getBannerDetails", {});
export const getPasswordPolicy = () => call("SelfRegistration.getPasswordPolicy", {});
export const getEmailDomain = () => call("SelfRegistration.getEmailDomain", {});
export const byPassGmailValidation = () => call("SelfRegistration.byPassGmailValidation", {});
export const getUniqueName = (p) => call("SelfRegistration.getUniqueName", p);
export const oktaUserCreation = (p) => call("SelfRegistration.oktaUserCreation", p);
export const sendEmailToControllerResend = (p) => call("SelfRegistration.sendEmailToControllerResend", p);
export const getUserEmail = (p) => call("SelfRegistration.getUserEmail", p);
export const encodeEmail = (p) => call("Utility.encodeEmail", p);
export const decodeEmail = (p) => call("Utility.decodeEmail", p);
export const getExpiryDate = (p) => call("SelfRegistration.getExpiryDate", p);
export const decodeUserEmail = (p) => call("SelfRegistration.decodeUserEmail", p);
export const homePageRedirection = (p) => call("MFAChallenge.homePageRedirection", p);
export const closeSessionWithId = (p) => call("MFAChallenge.closeSessionWithId", p);
export const encodePassword = (p) => call("Utility.encodePassword", p);
export const getSocureStatus = () => call("IDP_CreateContactProfile.getSocureStatus", {});
export const findFactor = (p) => call("MFAChallenge.findFactor", p);
export const mfaChallenge = (p) => call("MFAChallenge.mfaChallenge", p);
export const mfaChallengeVerify = (p) => call("MFAChallenge.mfaChallengeVerify", p);
export const mfaChallengeResend = (p) => call("MFAChallenge.mfaChallengeResend", p);
export const getUserId = (p) => call("SelfRegistration.getUserId", p);
// The live import is MFASecurityQuestion.getUser; the name here says which "user" call it is.
export const getSecurityQuestionUser = (p) => call("MFASecurityQuestion.getUser", p);
export const createUserLockedOutTransaction = (p) => call("Utility.createUserLockedOutTransaction", p);
export const enrollSecurityQuestion = (p) => call("MFASecurityQuestion.enrollSecurityQuestion", p);
export const changeSecurityQuestion = (p) => call("MFASecurityQuestion.changeSecurityQuestion", p);
export const checkSecurityQuestion = (p) => call("MFASecurityQuestion.checkSecurityQuestion", p);
export const getOktaSecQuestionSettingsByLanguage = (p) => call("MFASecurityQuestion.getOktaSecQuestionSettingsByLanguage", p);
export const isGuestUser = () => call("MFAChallenge.isGuestUser", {});
export const decodePassword = (p) => call("Utility.decodePassword", p);
export const enrollSMS = (p) => call("EnrollmentMFA.enrollSMS", p);
export const activateFactor = (p) => call("EnrollmentMFA.activateFactor", p);
export const resendCode = (p) => call("EnrollmentMFA.resendCode", p);
