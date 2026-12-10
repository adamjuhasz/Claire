import { LightningElement } from "lwc";

// Site-wide alert banner. No active banner in the gym by default; the component
// renders its child modal slot so the DOM matches the live header.
export default class AlertBanner extends LightningElement {
  showBanner = false;
}
