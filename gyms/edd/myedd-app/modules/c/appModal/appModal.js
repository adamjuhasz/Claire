import { LightningElement, api } from "lwc";

export default class AppModal extends LightningElement {
  @api headerName;
  @api isCloseButtonHidden = false;
  @api shouldHideBackdrop = false;

  showModal = false;
  wrapperStyle = "slds-modal slds-fade-in-open";
  headerStyle = "slds-modal__header";

  @api
  open() {
    this.showModal = true;
  }
  @api
  close() {
    this.showModal = false;
  }
}
