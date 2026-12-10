import { LightningElement, api } from "lwc";

// Session timer. The live site counts down and warns before 30 minutes. The gym
// renders the component (so the DOM matches) but leaves the countdown inert.
export default class ScpTimer extends LightningElement {
  @api count;
  @api pageName;
}
