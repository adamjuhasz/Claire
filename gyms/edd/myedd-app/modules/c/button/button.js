import { LightningElement, api } from "lwc";

const BUTTON_TYPE = { primary: "edd-btn-primary", secondary: "edd-btn-secondary" };

export default class Button extends LightningElement {
  @api type;
  @api label;
  @api name;
  @api setMarginBottom;
  @api notifyRendered;
  _icon;
  buttonClassList;

  @api
  get icon() {
    return this._icon;
  }
  set icon(v) {
    this._icon = v;
  }

  @api
  getButtonWidth() {
    const b = this.template.querySelector("button");
    return b ? b.getBoundingClientRect().width : 0;
  }
  @api
  setButtonWidth(px) {
    this.template.querySelector("button").style.width = px + "px";
  }
  @api
  resetWidth() {
    this.template.querySelector("button").style.width = "";
  }

  connectedCallback() {
    if (BUTTON_TYPE[this.type] == null) return;
    this.buttonClassList = "edd-btn " + BUTTON_TYPE[this.type];
    if (this._icon) this._icon = this._icon + " padding-after-icon";
    if (this.setMarginBottom) this.buttonClassList += " edd-grp-btn-bottom  edd-grp-btn-bottom1";
    this.buttonClassList += " edd-btn-fill inlineFlex justify-content-center";
  }

  renderedCallback() {
    if (this.notifyRendered) this.notifyRendered();
  }

  onClickhandler() {
    this.dispatchEvent(new CustomEvent("buttonclick"));
  }
}
