import { LightningElement, api } from "lwc";
import LABELS from "c/labels";

export default class Navigation extends LightningElement {
  @api navbar = false;
  @api languageChosen = "en_US";

  label = LABELS;
  logo_large = "/myedd/static/img/edd.svg";
  logo_small = "/myedd/static/img/edd.svg";

  navigate(url) {
    window.location.assign(url);
  }
  handleHome(e) {
    e.preventDefault();
    this.navigate("/myedd/s/");
  }
  handleProfile(e) {
    e.preventDefault();
    this.navigate("/myedd/s/scpprofile");
  }
  handleLogout(e) {
    e.preventDefault();
    this.navigate("/myedd/s/logout");
  }
  toggleNavbar() {
    const menu = this.template.querySelector(".navbar-collapse");
    if (menu) menu.classList.toggle("hideMenu");
  }
}
