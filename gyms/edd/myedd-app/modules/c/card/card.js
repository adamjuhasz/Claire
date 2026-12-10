import { LightningElement, api } from "lwc";
import labels from "c/labels";
import { openSitePage } from "c/nav";
import { getSocureStatus } from "c/api";

const CARD_TYPES = {
  default: "card-default",
  understated: "card-understated",
  error: "card-error",
  success: "card-success",
  warning: "card-warning",
  understated2: "card-understated2",
};

/** A status card: a coloured title bar with an icon, and a rich-text body under it. */
export default class Card extends LightningElement {
  @api type;
  @api header;
  @api body;
  @api enableAutoScroll = false;
  @api link = { warningLabelPrefix: "", warningLabelSuffix: "", warningLinkLabel: "", linkURL: "" };

  cardClassList;
  icon;
  card;
  containsLink = false;
  label = { Homepage_Warning_Header: labels.Homepage_Warning_Header };

  // The look is fixed when the card is made; a later change of type does not redraw it.
  connectedCallback() {
    if (this.header === this.label.Homepage_Warning_Header) this.containsLink = true;
    if (CARD_TYPES[this.type] == null) return;
    this.cardClassList = "card-style slds-p-around_medium " + CARD_TYPES[this.type];
    if (this.type === "default") this.card = "card card-default-border";
    else if (this.type === "understated") this.card = "card card-understated-border";
    else if (this.type === "error") {
      this.icon = "ca-gov-icon-info-line padding-after-icon";
      this.card = "card card-error-border";
    } else if (this.type === "success") {
      this.icon = "ca-gov-icon-check-line padding-after-icon";
      this.card = "card card-success-border";
    } else if (this.type === "warning") {
      this.icon = "ca-gov-icon-warning-triangle padding-after-icon";
      this.card = "card card-warning-border";
    } else if (this.type === "understated2") this.card = "card card-understated2-border";
  }

  renderedCallback() {
    if (!this.enableAutoScroll) return;
    const card = this.template.querySelector('[data-id="errorCard"]');
    if (card) card.scrollIntoView({ behaivor: "smooth", block: "center" });
  }

  // The "Verify Your Identity" card links to the identity step the visitor is at.
  redirectToVerification() {
    getSocureStatus().then((status) => {
      if (this.link.linkURL.indexOf("=") <= 0) return;
      const language = this.link.linkURL.split("=")[1];
      if (!status) openSitePage("/s/?language=" + language);
      if (status.Status__c === "Accepted") openSitePage("/s/scpidverified?language=" + language);
      else if (status.Status__c === "In-progress") openSitePage("/s/idpcontactprofileverification?language=" + language);
      else openSitePage("/s/?language=" + language);
    });
  }

  get computedScrollId() {
    return this.enableAutoScroll ? "errorCard" : null;
  }
}
