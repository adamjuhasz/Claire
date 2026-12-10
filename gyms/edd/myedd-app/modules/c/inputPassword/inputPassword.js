import { LightningElement, api } from "lwc";

const RULES = [
  { id: "length", label: "Use 8 to 72 characters", test: (v) => v.length >= 8 && v.length <= 72 },
  { id: "letter", label: "Use uppercase and lowercase letters", test: (v) => /[a-z]/.test(v) && /[A-Z]/.test(v) },
  { id: "number", label: "Use a number", test: (v) => /[0-9]/.test(v) },
  { id: "sym", label: "Use a symbol (such as !@#$)", test: (v) => /[^A-Za-z0-9]/.test(v) },
];

export default class InputPassword extends LightningElement {
  @api name;
  @api label;
  @api id;
  @api placeholder = "";
  @api required = false;
  @api maxLength = 72;
  @api validateSet = false;
  @api alertText = "";

  shown = false;
  current = "";

  @api
  get value() {
    const el = this.template.querySelector("input");
    return el ? el.value : "";
  }
  set value(v) {
    const el = this.template.querySelector("input");
    if (el) el.value = v;
  }

  get visibility() {
    return this.shown ? "Hide" : "Show";
  }
  get toggleIconClass() {
    return this.shown ? "ca-gov-icon-eye-slash set-icon" : "ca-gov-icon-eye set-icon";
  }
  get errorClass() {
    return "edd-alert-text text-danger" + (this.alertText ? "" : " d-none");
  }
  get rules() {
    return RULES.map((r) => {
      const pass = this.current.length > 0 && r.test(this.current);
      return {
        id: r.id,
        label: r.label,
        rowClass: "toAddCss d-flex",
        iconClass: this.current.length === 0 ? "ca-gov-icon-circle set-req-icon" : pass ? "ca-gov-icon-check-mark set-req-icon pass" : "ca-gov-icon-close-mark set-req-icon fail",
        iconAria: pass ? "Pass" : "Fail",
      };
    });
  }

  handleChange(e) {
    this.current = e.target.value;
    this.dispatchEvent(new CustomEvent("change", { detail: e.target.value }));
  }
  toggleVisibility() {
    this.shown = !this.shown;
    const el = this.template.querySelector("input");
    if (el) el.type = this.shown ? "text" : "password";
  }
  handleKeyDown(e) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      this.toggleVisibility();
    }
  }
}
