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
export const sessionTimerDetails = () => call("SelfRegistration.sessionTimerDetails", {});
export const getBannerDetails = () => call("BannerController.getBannerDetails", {});
