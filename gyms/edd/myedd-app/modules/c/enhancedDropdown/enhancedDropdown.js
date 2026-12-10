import { LightningElement, api, track } from "lwc";
import { loadStyle, resourceUrl } from "lightning/platformResourceLoader";

const truthy = (v) => v === true || v === "true";
const ITEMS = '.slds-listbox__item[data-option="drop"]';

/**
 * The SLDS combobox myEDD uses for its menus (written language, security
 * question, ...): a box that shows the chosen label and a listbox that opens on
 * click. There is no native select and no hidden input; the parent hears the
 * choice through the `dropdownchange` event.
 *
 * The live component also has a grouped layout (used for state lists). No page
 * in the gym uses it yet, so only the flat list is built here.
 */
export default class EnhancedDropdown extends LightningElement {
  _showSeparator = false;
  _showFieldInstFlag = false;
  _separatorIndex = 0;
  _selectedLabel = "Select a Month";
  _selectedValue;
  _fieldName = "Country";
  _fieldInstruction;
  _errorMsgFlag = false;
  _errorMsg;
  _uid = Math.random().toString(36).slice(2);
  _rawOptions;
  @track _options = [];
  @track hasError = false;
  activeDescendantId;
  isDropdownOpen = false;
  lastFocusedIndex;
  hoverWired = new WeakSet();

  handleDocumentClick = () => {
    const drop = this.template.querySelector(".drop");
    if (drop !== null) {
      drop.classList.remove("slds-is-open");
      this.isDropdownOpen = false;
    }
    const at = this.items().findIndex((el) => el.getAttribute("data-value") === this.selectedValue);
    this.lastFocusedIndex = at !== -1 ? at : 0;
    this.activeDescendantId = this._options[this.lastFocusedIndex]?.domId || null;
  };

  @api
  setErrorState(on) {
    this.hasError = !!on;
    const box = this.template.querySelector(".slds-input_faux");
    if (box) box.classList.toggle("edd-input-error", this.hasError);
  }
  @api
  clearError() {
    this.setErrorState(false);
  }
  @api
  focusCombobox() {
    const box = this.template.querySelector('[role="combobox"]') || this.template.querySelector(".slds-combobox__input");
    if (box) box.focus({ preventScroll: false });
  }
  /** Say a message to screen readers through the hidden live region. */
  @api
  readError(message) {
    const live = this.template.querySelector('[data-id="srAnnouncer"]');
    if (!live) return;
    setTimeout(() => {
      setTimeout(() => {
        live.textContent = "";
        setTimeout(() => {
          live.textContent = `${message}`;
        }, 150);
      }, 50);
    }, 600);
  }

  @api
  get selectedValue() {
    return this._selectedValue;
  }
  set selectedValue(v) {
    this._selectedValue = v;
    if (Array.isArray(this._rawOptions)) this._options = this.build(this._rawOptions);
  }
  @api
  get selectedLabel() {
    return this._selectedLabel;
  }
  set selectedLabel(v) {
    this._selectedLabel = v;
  }
  @api
  get fieldName() {
    return this._fieldName;
  }
  set fieldName(v) {
    this._fieldName = v;
  }
  @api
  get showSeparator() {
    return this._showSeparator;
  }
  set showSeparator(v) {
    this._showSeparator = truthy(v);
  }
  @api
  get showFieldInstFlag() {
    return this._showFieldInstFlag;
  }
  set showFieldInstFlag(v) {
    this._showFieldInstFlag = truthy(v);
  }
  @api
  get fieldInstruction() {
    return this._fieldInstruction;
  }
  set fieldInstruction(v) {
    this._fieldInstruction = v;
  }
  @api
  get separatorIndex() {
    return this._separatorIndex;
  }
  set separatorIndex(v) {
    this._separatorIndex = Number(v) || 0;
  }
  @api
  get options() {
    return this._options;
  }
  set options(list) {
    if (Array.isArray(list)) {
      this._rawOptions = list;
      this._options = this.build(list);
    } else this._options = [];
  }
  @api
  get errorMsg() {
    return this._errorMsg;
  }
  set errorMsg(v) {
    this._errorMsg = v;
  }
  @api
  get errorMsgFlag() {
    return this._errorMsgFlag;
  }
  set errorMsgFlag(v) {
    this._errorMsgFlag = truthy(v);
  }

  get labelId() {
    return `edd-label-${this._uid}`;
  }
  get comboId() {
    return `edd-combo-${this._uid}`;
  }
  get listboxId() {
    return `edd-listbox-${this._uid}`;
  }
  get errorId() {
    return `edd-error-${this._uid}`;
  }
  get computedActiveDescendant() {
    return this.activeDescendantId || null;
  }
  get computedDescribedBy() {
    return this.errorMsgFlag ? this.errorId : null;
  }
  get instructionText() {
    // The live text ends in a non-breaking space (U+00A0).
    return (this.fieldInstruction || "") + "\xa0";
  }
  get expanded() {
    return this.isDropdownOpen ? "true" : "false";
  }
  get invalid() {
    return this.hasError ? "true" : "false";
  }

  connectedCallback() {
    document.addEventListener("click", this.handleDocumentClick);
  }
  disconnectedCallback() {
    document.removeEventListener("click", this.handleDocumentClick);
  }
  renderedCallback() {
    this.attachHoverListeners();
    if (this.runOnce) {
      this.runOnce = false;
      this.loadStyleScripts();
    }
  }

  runOnce = true;
  retryAttempts = 0;
  // The site's own rules for the combobox and for Lightning inputs arrive after
  // the first render, so they follow every component stylesheet in the head.
  loadStyleScripts() {
    Promise.all([
      loadStyle(this, resourceUrl.dropdown_ovrrides),
      loadStyle(this, resourceUrl.custom_lightning_input_css),
    ]).catch(() => this.retryLoadResource());
  }
  retryLoadResource() {
    if (this.retryAttempts >= 5) return;
    this.retryAttempts++;
    setTimeout(() => this.loadStyleScripts(), 500 * this.retryAttempts);
  }

  items() {
    return Array.from(this.template.querySelectorAll(ITEMS));
  }

  build(list) {
    return list.map((o, i) => ({
      label: o.label,
      value: o.value,
      domId: `edd-opt-${this._uid}-${o.value}`,
      isSelected: o.value === this.selectedValue ? "true" : "false",
      showSeparator: this.showSeparator ? this.separatorIndex === i : this.showSeparator,
    }));
  }

  attachHoverListeners() {
    const items = this.items();
    items.forEach((item, i) => {
      const row = item.querySelector(".focusn");
      if (this.hoverWired.has(row)) return;
      this.hoverWired.add(row);
      row.addEventListener("mousemove", () => {
        this.clearFocusStyles(items);
        row.classList.add("slds-has-focus1");
        this.lastFocusedIndex = i;
      });
      row.addEventListener("mouseleave", () => row.classList.remove("slds-has-focus1"));
    });
  }

  clearFocusStyles(items) {
    items.forEach((item) => item.querySelector(".focusn").classList.remove("slds-has-focus1"));
  }

  /** Give one row a class and take it from the others. */
  paint(cls, index) {
    this.items().forEach((item, i) => {
      const row = item.querySelector(".focusn");
      if (!row) return;
      if (i === index) {
        row.classList.add(cls);
        row.scrollIntoView({ block: "nearest" });
      } else row.classList.remove(cls);
    });
  }

  syncActive() {
    this.activeDescendantId = this._options[this.lastFocusedIndex]?.domId || null;
  }

  toggleVisibility(e) {
    this.template.querySelector(".drop").classList.add("slds-is-open");
    this.isDropdownOpen = true;
    e.stopPropagation();
    const at = this.items().findIndex((el) => el.getAttribute("data-value") === this.selectedValue);
    this.lastFocusedIndex = at;
    requestAnimationFrame(() => {
      this.paint("selected-option-color", at);
      this.syncActive();
    });
  }

  handleOptionClick(e) {
    const byKey = e.type === "keypress";
    if (byKey) e.preventDefault();
    if (!byKey || e.key === "Enter") {
      const drop = this.template.querySelector(".drop");
      if (drop !== null) {
        drop.classList.remove("slds-is-open");
        this.isDropdownOpen = false;
      }
    }
    e.stopPropagation();
    if (e.currentTarget.getAttribute("data-option") === "drop") {
      this.selectedLabel = e.currentTarget.getAttribute("data-label");
      this.selectedValue = e.currentTarget.getAttribute("data-value");
    }
    this.paint("slds-has-focus11", this.lastFocusedIndex);
    this.emitSelectionEvent();
    this.syncActive();
  }

  handleKeyDown(e) {
    const drop = this.template.querySelector(".drop");
    const items = this.items();
    const count = items.length;
    const letter = e.key.toLowerCase();

    if (e.key === "Escape" || e.key === "Tab") {
      if (drop.classList.contains("slds-is-open")) {
        drop.classList.remove("slds-is-open");
        this.isDropdownOpen = false;
      }
      const at = items.findIndex((el) => el.getAttribute("data-value") === this.selectedValue);
      this.lastFocusedIndex = at !== -1 ? at : 0;
      return;
    }
    if (/^[a-zA-Z]$/.test(letter)) {
      const from = (this.lastFocusedIndex + 1) % count;
      const hit = items.findIndex((_, i) => items[(from + i) % count].getAttribute("data-label")?.toLowerCase().startsWith(letter));
      if (hit !== -1) {
        this.lastFocusedIndex = (from + hit) % count;
        this.paint("slds-has-focus1", this.lastFocusedIndex);
        this.syncActive();
      }
      e.preventDefault();
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!this.isDropdownOpen || count === 0) return;
      const step = e.key === "ArrowDown" ? 1 : -1;
      if (this.lastFocusedIndex === undefined || this.lastFocusedIndex === null) this.lastFocusedIndex = step === 1 ? 0 : count - 1;
      else this.lastFocusedIndex = (this.lastFocusedIndex + step + count) % count;
      this.paint("slds-has-focus1", this.lastFocusedIndex);
      this.syncActive();
      e.preventDefault();
    } else if (e.key === "Enter" || e.code === "Space") {
      const wasOpen = drop.classList.contains("slds-is-open");
      drop.classList.toggle("slds-is-open", !wasOpen);
      this.isDropdownOpen = !wasOpen;
      if (this.lastFocusedIndex === undefined) {
        const at = items.findIndex((el) => el.getAttribute("data-value") === this.selectedValue);
        this.lastFocusedIndex = at !== -1 ? at : 0;
      }
      requestAnimationFrame(() => {
        items.forEach((item, i) => {
          const row = item.querySelector(".focusn");
          if (!row) return;
          if (i === this.lastFocusedIndex) {
            row.classList.add("selected-option-color");
            row.classList.remove("slds-has-focus1");
            row.scrollIntoView({ block: "nearest" });
            this.selectedLabel = item.getAttribute("data-label");
            this.selectedValue = item.getAttribute("data-value");
            this.emitSelectionEvent();
          } else {
            row.classList.remove("selected-option-color");
            row.classList.remove("slds-has-focus1");
          }
        });
        this.syncActive();
      });
      e.preventDefault();
    }
  }

  emitSelectionEvent() {
    this.dispatchEvent(new CustomEvent("dropdownchange", { detail: { value: this.selectedValue, fieldName: this.fieldName }, bubbles: true, composed: true }));
  }

  preventOptionMouseDown(e) {
    e.preventDefault();
  }
}
