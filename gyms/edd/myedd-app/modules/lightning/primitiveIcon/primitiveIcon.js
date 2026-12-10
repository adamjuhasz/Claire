import { LightningElement, api } from "lwc";

// Path data for the utility glyphs the pages use (520x520 view box).
const PATHS = {
  down: "M83 140h354c10 0 17 13 9 22L273 374c-6 8-19 8-25 0L73 162c-7-9-1-22 10-22",
  close:
    "M310 254l130-131c6-6 6-15 0-21l-20-21c-6-6-15-6-21 0L268 212a10 10 0 01-14 0L123 80c-6-6-15-6-21 0l-21 21c-6 6-6 15 0 21l131 131c4 4 4 10 0 14L80 399c-6 6-6 15 0 21l21 21c6 6 15 6 21 0l131-131a10 10 0 0114 0l131 131c6 6 15 6 21 0l21-21c6-6 6-15 0-21L310 268a10 10 0 010-14z",
};

export default class PrimitiveIcon extends LightningElement {
  @api glyph = "";
  _size = "medium";
  _variant = "";

  @api
  get size() {
    return this._size;
  }
  set size(value) {
    this._size = value || "medium";
    this.setAttribute("size", this._size);
  }

  @api
  get variant() {
    return this._variant;
  }
  set variant(value) {
    this._variant = value || "";
    this.setAttribute("variant", this._variant);
  }

  get path() {
    return PATHS[this.glyph] || "";
  }

  get svgClass() {
    return `slds-icon slds-icon-text-default slds-icon_${this._size}`;
  }
}
