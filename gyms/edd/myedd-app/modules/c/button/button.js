import { LightningElement, api } from "lwc";

export default class Button extends LightningElement {
  @api name;
  @api label;
  @api icon;
  @api buttonClassList = "edd-btn edd-btn-primary";

  handleClick() {
    this.dispatchEvent(new CustomEvent("buttonclick", { detail: this.name }));
  }
}
