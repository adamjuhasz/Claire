import { LightningElement } from "lwc";
import labels from "c/labels";
import { openSitePage } from "c/nav";
import { decodeUserEmail, createUserLockedOutTransaction } from "c/api";

/** "Account Locked": shown after too many failed tries; the way on is a password reset. */
export default class AccountLockedOut extends LightningElement {
  languageChosen;
  label = {
    Account_Locked_Content: labels.Account_Locked_Content,
    Account_Locked: labels.Account_Locked,
    Reset_Password_Title_Header: labels.Reset_Password_Title_Header,
  };

  renderedCallback() {
    const header = this.template.querySelector(".comp-header");
    if (header != null) document.title = header.innerHTML;
  }

  // The page records the lockout against the account named in the address.
  async connectedCallback() {
    const params = new URL(location.href).searchParams;
    const language = params.get("language");
    this.languageChosen = language != null && language.length > 0 ? language : "en_US";
    const hash = `${encodeURIComponent(params.get("userEmail"))}`;
    if (hash == null || hash.length === 0) return;
    const known = window.sessionStorage.getItem(hash);
    if (known != null && known.length > 0) this.handleCreateUserLockedOutTransaction(known);
    else {
      try {
        const email = await decodeUserEmail({ encodedEmail: hash, compName: "accountLockedOut.js" });
        window.sessionStorage.setItem(hash, email);
        await createUserLockedOutTransaction({ email });
      } catch (e) {
        return;
      }
    }
  }

  handleCreateUserLockedOutTransaction(email) {
    createUserLockedOutTransaction({ email })
      .then(() => {})
      .catch(() => {});
  }

  handleAccountLocked() {
    openSitePage("/s/scpforgotpassword?language=" + this.languageChosen);
  }

  handleSkipLink() {
    const header = this.template.querySelector('h1[data-id="skip-content"]');
    if (header === null) return;
    this.template.querySelector(".main-content").scrollIntoView({ behavior: "smooth" });
    header.focus();
  }
}
