import { LightningElement, api } from "lwc";

/** A plain message screen: a heading, a body, and an optional button and link. */
export default class Message extends LightningElement {
  @api type;
  @api label;
  @api name;
  @api icon;
  @api header;
  @api body;
  @api showLink;
  @api anchorLabel;
  @api factorType;
  @api factorId;
  @api contactUs = false;

  messageHeader;
  messageBody;
  btnType;
  btnName;
  btnIcon;
  btnLabel;
  showButton = false;

  connectedCallback() {
    this.messageHeader = "message-header comp-header";
    this.messageBody = "message-body";
    // The button shows only when the page gives it a look.
    if (this.type) this.showButton = true;
    this.btnType = this.type;
    this.btnName = this.name;
    this.btnIcon = this.icon;
    this.btnLabel = this.label;
  }

  renderedCallback() {
    const header = this.template.querySelector(".comp-header");
    if (header != null) document.title = header.innerHTML;
  }

  navigateToAuthentication() {
    this.dispatchEvent(new CustomEvent("redirecttooptionscreen"));
  }

  handleSubmit() {
    if (this.factorId && this.factorType) this.eventDispatch();
    else this.dispatchEvent(new CustomEvent("submit"));
  }

  eventDispatch() {
    this.dispatchEvent(new CustomEvent("resendnewcode", { detail: { factorId: this.factorId, factortype: this.factorType } }));
  }

  @api
  focusHeader() {
    const header = this.template.querySelector('h1[data-id="skip-content"]');
    if (header !== null) {
      header.focus();
      this.skipLinkTriggered = true;
    }
  }
}
