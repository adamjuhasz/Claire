import { LightningElement, api } from "lwc";
import LABELS from "c/labels";

export default class Navigation extends LightningElement {
  @api navbar = false;
  @api languageChosen = "en_US";

  label = LABELS;
  logo_large = "/resource/1794889337000/ca_images/EDDNextLogo.svg";
  logo_small = "/resource/1794889337000/ca_images/EDDNextLogo.svg";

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
