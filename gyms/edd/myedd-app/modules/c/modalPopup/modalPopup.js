import { LightningElement, api } from "lwc";
import LABELS from "c/labels";

export default class ModalPopup extends LightningElement {
  @api navigate;
  @api content;
  @api modalSize = "small";

  label = LABELS;
  wrapperStyle = "slds-modal slds-fade-in-open slds-modal_small";
  headerStyle = "slds-modal__header";
  shouldHideBackdrop = false;

  closeModal() {
    this.dispatchEvent(new CustomEvent("closemodal"));
  }
  handleContinue() {
    if (this.navigate) window.open(this.navigate, "_blank", "noopener");
    this.closeModal();
  }
}
