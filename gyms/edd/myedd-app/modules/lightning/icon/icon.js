import { LightningElement, api } from "lwc";

const BOUNDARY_STYLE = "--sds-c-icon-color-background: var(--slds-c-icon-color-background, transparent)";

/**
 * lightning-icon, as far as the myEDD pages use it: a utility icon drawn as an
 * inline SVG. The host carries the icon's own classes and its `icon-name`.
 */
export default class Icon extends LightningElement {
  _iconName = "";
  @api size = "medium";
  @api variant = "";

  @api
  get iconName() {
    return this._iconName;
  }
  set iconName(value) {
    this._iconName = value || "";
    this.setAttribute("icon-name", this._iconName);
  }

  connectedCallback() {
    const [category, name] = this._iconName.split(":");
    if (category && name) this.classList.add(`slds-icon-${category}-${name}`);
    this.classList.add("slds-icon_container");
  }

  // The boundary's style is written as an attribute so it reads exactly as the
  // live one does; a template style would be re-serialised by the browser.
  renderedCallback() {
    const boundary = this.template.querySelector("span");
    if (boundary && !boundary.hasAttribute("style")) boundary.setAttribute("style", BOUNDARY_STYLE);
  }

  get glyph() {
    return this._iconName.split(":")[1] || "";
  }
}
