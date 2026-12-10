import { LightningElement } from "lwc";
import { getSupportedLanguageList } from "c/api";
import { urlParam } from "c/nav";

export default class UtilityHeader extends LightningElement {
  caGovLogoGold = "/resource/1732588578000/new_ca_image";
  showModalPopup = false;
  navigate;
  languageOptions = [];
  displayLanguage;
  languageMap = new Map();
  runOnce = true;
  displayLanguageCode;
  languageAriaLabel = "Language Dropdown";

  get hasLanguageOptions() {
    return this.languageOptions != null && this.languageOptions.length > 0;
  }

  connectedCallback() {
    this.displayLanguageCode = urlParam("language") || "";
    this.handleRetrieveActiveLanguages();
    this._handler = this.close.bind(this);
    this._eschandler = this.handleEscKey.bind(this);
    document.addEventListener("click", this._handler);
    document.addEventListener("keyup", this._eschandler);
  }

  disconnectedCallback() {
    document.removeEventListener("click", this._handler);
    document.removeEventListener("keyup", this._eschandler);
  }

  toggleDropdown(e) {
    const menu = this.template.querySelector(".dropdown-menu");
    if (menu.classList.contains("show")) menu.classList.remove("show");
    else menu.classList.add("show");
    e.stopPropagation();
    return false;
  }

  /** Choosing a language reloads the page with that language in its address. */
  handleClick(e) {
    e.stopPropagation();
    const code = e.currentTarget.dataset.code;
    const here = new URL(window.location.href);
    if (here.searchParams.get("language") === code) return;
    here.searchParams.set("language", code);
    window.open(here.pathname + here.search + here.hash, "_self");
  }

  close() {
    const menu = this.template.querySelector(".dropdown-menu");
    if (menu && menu.classList.contains("show")) {
      menu.classList.remove("show");
      menu.classList.add("hide");
    }
  }

  handleRetrieveActiveLanguages() {
    getSupportedLanguageList()
      .then((rows) => {
        if (!rows) return;
        for (const row of rows) {
          this.languageMap.set(row.Language_Code__c, row);
          this.languageOptions = [...this.languageOptions, { label: row.Language_Name__c, value: row.Language_Code__c }];
        }
        this.displayLanguage = this.languageMap.get(urlParam("language")).Display_Language__c;
        this.languageAriaLabel += this.displayLanguage;
      })
      .catch(() => {});
  }

  renderedCallback() {
    if (!this.runOnce || !this.displayLanguageCode) return;
    const current = this.template.querySelector('a.dropdown-item[data-code="' + this.displayLanguageCode + '"]');
    if (current) {
      current.closest("li").classList.add("selected-language");
      this.runOnce = false;
    }
  }

  handleEnterDropdown(e) {
    if (e.keyCode === 13 || e.key === "Enter") this.toggleDropdown(e);
  }

  handleEscKey(e) {
    if (e.key === "Escape") this.close();
  }
}
