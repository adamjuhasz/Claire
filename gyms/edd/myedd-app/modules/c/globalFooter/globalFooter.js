import { LightningElement } from "lwc";
import LABELS from "c/labels";

export default class GlobalFooter extends LightningElement {
  label = LABELS;
  showModalPopup = false;

  nav(url) {
    window.location.assign(url);
  }
  contactEDD(e) {
    e.preventDefault();
    this.nav("/myedd/static/info/contact");
  }
  conditions(e) {
    e.preventDefault();
    this.nav("/myedd/static/info/conditions");
  }
  privacy(e) {
    e.preventDefault();
    this.nav("/myedd/static/info/privacy");
  }
  accessibility(e) {
    e.preventDefault();
    this.nav("/myedd/static/info/accessibility");
  }
}
