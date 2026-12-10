import { LightningElement, api } from "lwc";

const SIZES = ["xx-small", "x-small", "small", "medium", "large"];
const VARIANTS = ["base", "brand", "inverse"];
const pick = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback);

/** lightning-spinner: the two-dot loading mark, with its text for screen readers. */
export default class Spinner extends LightningElement {
  @api alternativeText;
  @api size = "medium";
  @api variant;

  connectedCallback() {
    this.classList.add("slds-spinner_container");
    this.template.addEventListener("mousewheel", this.stopScrolling);
    this.template.addEventListener("touchmove", this.stopScrolling);
  }

  get computedClass() {
    const variant = pick(this.variant, VARIANTS, "base");
    const classes = ["slds-spinner"];
    if (variant !== "base") classes.push("slds-spinner_" + variant);
    classes.push("slds-spinner_" + pick(this.size, SIZES, "medium"));
    return classes.join(" ");
  }

  get validAlternativeText() {
    return typeof this.alternativeText === "string" && this.alternativeText.trim().length > 0;
  }

  stopScrolling(event) {
    event.preventDefault();
  }
}
