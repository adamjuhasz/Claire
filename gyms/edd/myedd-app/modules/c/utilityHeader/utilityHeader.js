import { LightningElement, api } from "lwc";

const LANGS = [
  { value: "en_US", label: "English" },
  { value: "hy", label: "Հայերեն (Armenian)" },
  { value: "zh_CN", label: "简体中文 (Chinese, Simplified)" },
  { value: "zh_TW", label: "繁體中文 (Chinese, Traditional)" },
  { value: "ko", label: "한국어 (Korean)" },
  { value: "es", label: "Español (Spanish)" },
  { value: "tl", label: "Tagalog" },
  { value: "vi", label: "Tiếng Việt (Vietnamese)" },
];

export default class UtilityHeader extends LightningElement {
  caGovLogoGold = "/myedd/static/img/cagov.svg";
  displayLanguage = "English";
  languageAriaLabel = "Select Language. English selected.";
  hasLanguageOptions = true;
  languageOptions = LANGS;
  showModalPopup = false;

  handleClick(e) {
    e.preventDefault();
    const label = e.currentTarget.getAttribute("data-label");
    if (label) this.displayLanguage = label.split(" (")[0];
    const menu = this.template.querySelector(".dropdown-menu");
    if (menu) menu.classList.remove("show");
  }
  toggleDropdown(e) {
    e.preventDefault();
    const menu = this.template.querySelector(".dropdown-menu");
    if (menu) menu.classList.toggle("show");
  }
}
