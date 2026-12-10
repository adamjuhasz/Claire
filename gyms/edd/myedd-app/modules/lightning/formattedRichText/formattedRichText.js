import { LightningElement, api } from "lwc";

/**
 * lightning-formatted-rich-text, as the myEDD pages use it: it shows a label
 * that holds markup. The values are the site's own label strings, so they are
 * written in as markup. A component that puts outside text into a label (an
 * email from the page's address) must escape it first: nothing here does.
 */
export default class FormattedRichText extends LightningElement {
  _value = "";
  @api disableLinkify = false;

  @api
  get value() {
    return this._value;
  }
  set value(v) {
    this._value = v == null ? "" : String(v);
    this.paint();
  }

  connectedCallback() {
    this.classList.add("slds-rich-text-editor__output");
  }

  renderedCallback() {
    this.paint();
  }

  paint() {
    const box = this.template.querySelector("span");
    // eslint-disable-next-line @lwc/lwc/no-inner-html
    if (box && box.innerHTML !== this._value) box.innerHTML = this._value;
  }
}
