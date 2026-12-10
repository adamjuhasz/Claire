import { LightningElement, api } from "lwc";

export default class GlobalHeader extends LightningElement {
  @api navbar = false;
  @api defaultLanguage = "en_US";
  @api pageName;
  @api showTimer = false;

  counter = 30;

  handleModal(e) {
    this.dispatchEvent(new CustomEvent("trackmodal", { detail: e.detail }));
  }
}
