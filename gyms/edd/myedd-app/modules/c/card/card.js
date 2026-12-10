import { LightningElement, api } from "lwc";

const ICON = {
  error: "ca-gov-icon-info-circle card-icon",
  success: "ca-gov-icon-check-circle card-icon",
  warning: "ca-gov-icon-warning-triangle card-icon",
};

export default class Card extends LightningElement {
  @api type = "error";
  @api header;
  @api body;

  get card() {
    return "card card-" + this.type + "-border";
  }
  get cardClassList() {
    return "card-style slds-p-around_medium card-" + this.type;
  }
  get icon() {
    return ICON[this.type] || ICON.error;
  }
  get computedScrollId() {
    return this.type + "CardContent";
  }
}
