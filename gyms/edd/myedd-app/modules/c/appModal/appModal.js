import { LightningElement, api, track } from "lwc";

const HEADER_THEME = {
  BASE: "slds-theme_alert-texture slds-theme_info",
  WARNING: "slds-theme_alert-texture slds-theme_warning",
  ERROR: "slds-theme_error slds-theme_alert-texture",
  OFFLINE: "slds-theme_alert-texture slds-theme_offline",
};

export default class AppModal extends LightningElement {
  @api modelHeaderStyle;
  @api headerName;
  @api modalSize;
  @api isCloseButtonHidden = false;
  @api modalName;
  @track shouldHideBackdrop = false;
  @track showModal;

  @api
  displayModal(show) {
    this.showModal = show;
    if (show) requestAnimationFrame(() => this.focusHeader());
  }

  @api
  focusHeader() {
    const header = this.template.querySelector("h2");
    if (header) {
      header.setAttribute("tabindex", "-1");
      header.focus();
      return;
    }
    const wrapper = this.template.querySelector('[data-id="modalWrapper"]');
    if (wrapper) {
      wrapper.setAttribute("tabindex", "-1");
      wrapper.focus();
    }
  }

  @api
  hideBackdrop() {
    this.shouldHideBackdrop = true;
  }

  hide() {
    this.showModal = false;
  }

  handleSlotContentChange() {
    const el = this.template.querySelector('[data-id="content"]');
    if (el) el.classList.remove("slds-hide");
  }
  handleSlotFooterChange() {
    const el = this.template.querySelector('[data-id="footer"]');
    if (el) el.classList.remove("slds-hide");
  }

  get headerStyle() {
    let theme = "";
    for (const [name, cls] of Object.entries(HEADER_THEME)) {
      if (this.modelHeaderStyle && this.modelHeaderStyle.toLowerCase() === name.toLowerCase()) {
        theme = cls;
        break;
      }
    }
    return "slds-modal__header " + theme;
  }
  get wrapperStyle() {
    let cls = "slds-modal slds-fade-in-open";
    if (this.modalSize) cls += " slds-modal_" + this.modalSize.toLowerCase();
    return cls;
  }
}
