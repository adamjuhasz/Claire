import { LightningElement, api } from "lwc";

export default class InputEmail extends LightningElement {
  @api name;
  @api label;
  @api id;
  @api placeholder = "";
  @api required = false;
  @api maxLength;
  @api alertText = "";

  @api
  get value() {
    const el = this.template.querySelector("input");
    return el ? el.value : "";
  }
  set value(v) {
    const el = this.template.querySelector("input");
    if (el) el.value = v;
  }

  get errorClass() {
    return "edd-alert-text text-danger" + (this.alertText ? "" : " d-none");
  }

  handleChange(e) {
    this.dispatchEvent(new CustomEvent("change", { detail: e.target.value }));
  }
}
