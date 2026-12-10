import { LightningElement, api } from "lwc";
import { sessionTimerDetails } from "c/api";

export default class GlobalHeader extends LightningElement {
  @api navbar = false;
  @api defaultLanguage;
  _pageName;
  counter;
  showTimer = false;

  /** A page that names itself asks the server how long its session timer runs. */
  @api
  get pageName() {
    return this._pageName;
  }
  set pageName(v) {
    this._pageName = v;
    if (!this.hasPageName) return;
    sessionTimerDetails({ compName: v })
      .then((data) => {
        if (data && data.Timer_Counter__c != null && String(data.Timer_Counter__c).length !== 0) {
          this.counter = parseInt(data.Timer_Counter__c, 10);
          this.showTimer = true;
        }
      })
      .catch(() => {});
  }

  get hasPageName() {
    return this._pageName != null && this._pageName !== "" && this._pageName.trim().length > 0;
  }
  get timerOn() {
    return this.hasPageName && this.showTimer;
  }

  handleModal(e) {
    this.dispatchEvent(new CustomEvent("trackmodal", { detail: e.detail }));
  }
}
