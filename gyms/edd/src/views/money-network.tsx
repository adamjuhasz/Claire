/**
 * "Enter Your Banking Information": the direct deposit page.
 *
 * On the live site this one page is not part of SDI Online. EDD's payment
 * processor (Money Network) hosts it, and it has its own look: no EDD header,
 * no step bar, labels above the boxes, a sample check, a blue Submit button
 * and the processor's footer. EDD's tutorial has one picture of it, and this
 * page is drawn from that picture.
 *
 * Nothing is known about the live page's markup, address or scripts. The
 * element names, ids and field names here are the gym's own.
 */
/** @jsxImportSource hono/jsx */
import type { Child, FC } from "hono/jsx";
import { raw } from "hono/html";
import type { Errors, Values } from "./webforms.tsx";

const SIM_NOTE = "SIMULATION. This is a practice copy for testing software. It is not a government or bank website. Do not enter real personal information.";

const CSS = `
*,*::before,*::after{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{background:#fff;color:#414042;font:14px/1.4 Univers,"Helvetica Neue",Helvetica,Arial,sans-serif;margin:0}
.gym-sim-banner{background:#fff3cd;border-bottom:1px solid #b38600;color:#3d2e00;font:700 13px/1.4 Arial,sans-serif;padding:3px 12px;text-align:center}
.mn-page{margin:0 auto;max-width:660px;padding:19px 82px 24px}
.mn-form{margin:0;width:357px}
h1{color:#414042;font-size:24px;font-weight:400;line-height:1.2;margin:0 0 15px}
h2{color:#0f6b9f;font-size:23px;font-weight:700;line-height:1.2;margin:8px 0 5px}
p{margin:0 0 14px}
.mn-req{color:#c8102e}
.mn-note{color:#6d6e71;font-size:13px;margin:0 0 23px}
.mn-note .mn-req,.mn-label .mn-req,.mn-check .mn-req,.mn-strong .mn-req{font-size:11px;vertical-align:5px}
.mn-field{margin:0 0 24px}
.mn-field.mn-input{margin-bottom:21px}
.mn-field.mn-last{margin-bottom:8px}
.mn-field.mn-name2{margin-bottom:18px}
.mn-field.mn-check-sample{margin-bottom:32px}
.mn-label{color:#414042;display:block;font-size:14px;font-weight:700;line-height:1.3;margin:0}
.mn-value{color:#6d6e71;display:block;line-height:1.3;margin-top:1px;text-transform:uppercase}
.mn-hint{color:#6d6e71;display:block;font-size:13.5px;line-height:1.3;margin:1px 0 0 5px}
.mn-box{display:block;margin-top:2px;position:relative}
.mn-box input{background:#fff;border:2px solid #77787b;border-radius:4px;color:#231f20;font:inherit;font-size:15px;height:36px;padding:0 10px;width:100%}
.mn-box input:focus{border-color:#0f6b9f;outline:2px solid #9ecbe6;outline-offset:1px}
.mn-box.mn-secret input{padding-right:78px}
.mn-show{align-items:center;background:none;border:0;color:#414042;cursor:pointer;display:flex;font:inherit;font-size:13px;gap:6px;height:32px;padding:0 8px;position:absolute;right:2px;top:2px}
.mn-field.mn-bad .mn-box input{border-color:#c8102e}
.mn-error{color:#c8102e;display:block;font-size:13px;margin-top:4px}
.mn-errors{border:2px solid #c8102e;border-radius:4px;color:#c8102e;margin:0 0 20px;padding:10px 12px}
.mn-errors ul{margin:0;padding-left:18px}
.mn-sample{margin:10px 0 0}
.mn-sample svg{display:block}
.mn-radios{margin-top:11px}
.mn-radio{align-items:center;color:#6d6e71;display:flex;gap:9px;margin-bottom:6px}
.mn-radio input,.mn-check input{accent-color:#0f6b9f;flex:none;height:13px;margin:0;width:13px}
.mn-strong{color:#414042;font-size:13.5px;font-weight:700;margin:19px 0 12px;white-space:nowrap}
.mn-links{margin:0 0 11px}
.mn-links a{color:#0f6b9f;display:block;line-height:1.5;text-decoration:underline dotted;text-underline-offset:3px}
.mn-check{align-items:flex-start;color:#6d6e71;display:flex;gap:5px;margin:0 0 21px;line-height:1.25}
.mn-check input{margin-top:2px}
.mn-check .mn-req{margin-right:-3px}
.mn-buttons{display:flex;gap:13px}
.mn-button{border-radius:4px;cursor:pointer;font:inherit;font-size:14px;height:40px;min-width:67px;padding:0 12px}
.mn-button.mn-back{background:#f4f4f4;border:2px solid #414042;color:#58595b}
.mn-button.mn-submit{background:#0f6b9f;border:2px solid #0f6b9f;color:#fff;font-weight:700}
.mn-footer{color:#414042;font-size:12.5px;line-height:1.75;margin-top:94px;text-align:center;width:357px}
.mn-footer a{color:#414042;display:block;text-decoration:underline}
.mn-footer span{display:block;margin-left:-82px;margin-right:-82px;white-space:nowrap}
`;

/** A drawing of a blank check that shows where the numbers are. Drawn for the gym. */
const SAMPLE_CHECK = `<svg xmlns="http://www.w3.org/2000/svg" width="357" height="195" viewBox="0 0 357 195" role="img" aria-label="Sample check. The routing number is the first group of numbers at the bottom, the account number is the second, the check number is the third.">
<rect x="0" y="0" width="357" height="147" fill="#dcedf4"/>
<g fill="none" stroke="#231f20" stroke-width="1.6"><path d="M17 27l12-8 12 8z"/><path d="M20 30v9M26 30v9M32 30v9M38 30v9M17 41h24M16 44h26"/></g>
<text x="179" y="40" font-family="Georgia,'Times New Roman',serif" font-size="13" font-weight="700" text-anchor="middle" fill="#231f20">SAMPLE</text>
<path d="M14 62h230M14 90h230" stroke="#a9bcc5" stroke-width="1.2"/>
<rect x="258" y="60" width="86" height="29" fill="#fff"/>
<g font-family="'Courier New',monospace" font-size="11" font-weight="700" fill="#231f20"><text x="18" y="132">:000000000</text><text x="116" y="132">:0000000000</text><text x="221" y="132">:000</text></g>
<g fill="none" stroke="#58595b" stroke-width="1.4"><path d="M18 138v19h68v-19M52 157v11"/><path d="M116 138v19h74v-19M153 157v11"/><path d="M221 138v19h26v-19M234 157v11"/></g>
<g font-family="Arial,Helvetica,sans-serif" font-size="9" font-weight="700" fill="#231f20" text-anchor="middle"><text x="52" y="180">Routing</text><text x="52" y="193">Number</text><text x="153" y="180">Account</text><text x="153" y="193">Number</text><text x="234" y="180">Check</text><text x="234" y="193">Number</text></g>
</svg>`;

const SCRIPT = `
document.addEventListener("click", function (event) {
  var button = event.target.closest && event.target.closest(".mn-show");
  if (!button) return;
  var input = document.getElementById(button.getAttribute("aria-controls"));
  var hidden = input.type === "password";
  input.type = hidden ? "text" : "password";
  button.querySelector("span").textContent = hidden ? "Hide" : "Show";
  button.setAttribute("aria-pressed", hidden ? "true" : "false");
});
`;

const EYE = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="10" viewBox="0 0 14 10" aria-hidden="true"><path d="M7 0C3.8 0 1.2 2 0 5c1.2 3 3.800 5 7 5s5.800-2 7-5c-1.200-3-3.800-5-7-5zm0 8.300A3.300 3.300 0 1 1 7 1.700a3.300 3.300 0 0 1 0 6.600zM7 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4z" fill="#414042"/></svg>`;

const str = (values: Values, name: string): string => {
  const v = values[name];
  return Array.isArray(v) ? (v[0] ?? "") : (v ?? "");
};

const Req: FC = () => <span class="mn-req">*</span>;

const Field: FC<{ name: string; label: string; hint?: string; errors: Errors; children?: Child }> = ({ name, label, hint, errors, children }) => (
  <div class={errors[name] ? "mn-field mn-input mn-bad" : "mn-field mn-input"}>
    <label class="mn-label" for={name}>
      <Req />
      {label}
    </label>
    {hint ? (
      <span class="mn-hint" id={`${name}-hint`}>
        {hint}
      </span>
    ) : null}
    {children}
    {errors[name] ? (
      <span class="mn-error field-error" id={`${name}-error`}>
        {errors[name]}
      </span>
    ) : null}
  </div>
);

/** The page frame: the gym's notice, the form, the processor's footer. */
export const MoneyNetworkPage: FC<{ title: string; token: string; errors: readonly string[]; children?: Child }> = ({ title, token, errors, children }) => (
  <html lang="en">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <meta name="robots" content="noindex, nofollow" />
      <title>{title}</title>
      <style>{raw(CSS)}</style>
    </head>
    <body>
      <div class="gym-sim-banner" role="note" data-gym="simulation-banner">
        {SIM_NOTE}
      </div>
      <main class="mn-page">
        <form class="mn-form" method="post" autocomplete="off" novalidate>
          <input type="hidden" name="token" value={token} />
          <h1>{title}</h1>
          {errors.length ? (
            <div class="mn-errors" id="error-summary" role="alert">
              <ul>
                {errors.map((e) => (
                  <li>{e}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {children}
        </form>
        <footer class="mn-footer">
          <a href="/static/info/not-simulated?to=https%3A%2F%2Fwww.moneynetwork.com%2F">Money Network Online Privacy Policy</a>
          <a href="/static/info/not-simulated?to=https%3A%2F%2Fwww.flagstar.com%2F">Flagstar Bank, N.A. Privacy Policy</a>
          <span>© 2024 Money Network Financial, LLC as processor on behalf of Flagstar Bank, N.A.</span>
        </footer>
      </main>
      <script>{raw(SCRIPT)}</script>
    </body>
  </html>
);

/** Everything between the title and the footer. Field names are plain: `routingNumber`, `accountNumber`, ... */
export const BankingForm: FC<{ firstName: string; lastName: string; values: Values; errors: Errors }> = ({ firstName, lastName, values, errors }) => {
  const secret = (name: string, label: string, hint?: string) => (
    <Field name={name} label={label} hint={hint} errors={errors}>
      <span class="mn-box mn-secret">
        <input id={name} name={name} type="password" inputmode="numeric" maxlength={17} value={str(values, name)} aria-describedby={hint ? `${name}-hint` : undefined} />
        <button type="button" class="mn-show" aria-controls={name} aria-pressed="false">
          {raw(EYE)}
          <span>Show</span>
        </button>
      </span>
    </Field>
  );
  const type = str(values, "accountType");
  const agreed = ["on", "true"].includes(str(values, "termsAccepted"));
  return (
    <>
      <p class="mn-note">
        <Req />
        Required Field
      </p>
      <div class="mn-field">
        <span class="mn-label">First Name</span>
        <span class="mn-value" id="firstName">
          {firstName}
        </span>
      </div>
      <div class="mn-field mn-name2">
        <span class="mn-label">Last Name</span>
        <span class="mn-value" id="lastName">
          {lastName}
        </span>
      </div>
      <div class="mn-field mn-check-sample">
        <span class="mn-label">Routing and Account Number Sample</span>
        <div class="mn-sample">{raw(SAMPLE_CHECK)}</div>
      </div>
      <Field name="routingNumber" label="Routing Number" hint="Routing number must be 9 digits." errors={errors}>
        <span class="mn-box">
          <input id="routingNumber" name="routingNumber" type="text" inputmode="numeric" maxlength={9} value={str(values, "routingNumber")} aria-describedby="routingNumber-hint" />
        </span>
      </Field>
      {secret("accountNumber", "Account Number", "Account number must be 5-17 digits.")}
      {secret("confirmAccountNumber", "Confirm Account Number")}
      <fieldset class={errors.accountType ? "mn-field mn-last mn-bad" : "mn-field mn-last"} style="border:0;margin-left:0;margin-right:0;padding:0;min-width:0">
        <legend class="mn-label" style="padding:0">
          <Req />
          Account Type
        </legend>
        <div class="mn-radios">
          {["Checking", "Savings"].map((option) => (
            <label class="mn-radio">
              <input type="radio" name="accountType" id={`accountType-${option}`} value={option} checked={type === option} />
              {option}
            </label>
          ))}
        </div>
        {errors.accountType ? (
          <span class="mn-error field-error" id="accountType-error">
            {errors.accountType}
          </span>
        ) : null}
      </fieldset>
      <h2>Before You Submit</h2>
      <p style="color:#6d6e71">If your bank does not accept direct deposit, you will receive benefit payments on a prepaid debit card.</p>
      <p class="mn-strong">
        <Req />
        You must read and agree to the following documents
      </p>
      <div class="mn-links">
        <a href="/moneynetwork/documents/direct-deposit-terms" target="_blank" rel="noopener">
          Direct Deposit Terms of Use (PDF)
        </a>
        <a href="/moneynetwork/documents/prepaid-card-disclosures" target="_blank" rel="noopener">
          Prepaid Debit Card Disclosures (PDF)
        </a>
      </div>
      <label class="mn-check">
        <Req />
        <input type="checkbox" name="termsAccepted" id="termsAccepted" checked={agreed} />
        <span>I have read and agree to the terms of use and disclosures.</span>
      </label>
      {errors.termsAccepted ? (
        <span class="mn-error field-error" id="termsAccepted-error" style="margin:-14px 0 18px">
          {errors.termsAccepted}
        </span>
      ) : null}
      <div class="mn-buttons">
        <button type="submit" class="mn-button mn-back" name="action" value="back">
          Back
        </button>
        <button type="submit" class="mn-button mn-submit" name="action" value="next">
          Submit
        </button>
      </div>
    </>
  );
};

/**
 * The two documents the form makes the claimant agree to. On the live site they
 * are the processor's PDFs. Here each is a short page in the gym's own words, so
 * that someone who wants to read before agreeing has something to read.
 */
export const MONEY_NETWORK_DOCUMENTS: Record<string, { title: string; sections: Array<{ heading: string; lines: string[] }> }> = {
  "direct-deposit-terms": {
    title: "Direct Deposit Terms of Use",
    sections: [
      {
        heading: "What you agree to",
        lines: [
          "You ask that your benefit payments be sent to the bank account you enter on the form.",
          "You state that the account is yours, alone or jointly, and that the routing and account numbers are correct.",
          "You allow the processor to correct a payment that was sent to your account in error.",
        ],
      },
      {
        heading: "If a deposit cannot be made",
        lines: [
          "If your bank does not accept a deposit, later payments are put on a prepaid debit card that is mailed to you.",
          "A payment sent to an account you entered wrongly may be delayed while it is traced.",
        ],
      },
      {
        heading: "Changing or ending direct deposit",
        lines: ["You can change your bank account, or go back to another payment option, from your online account at any time. A change applies to payments issued after it."],
      },
      { heading: "Your information", lines: ["The account details you give are used to pay your benefits and for nothing else."] },
    ],
  },
  "prepaid-card-disclosures": {
    title: "Prepaid Debit Card Disclosures",
    sections: [
      { heading: "When this applies", lines: ["This applies only if your payments are put on a prepaid debit card: because you chose the card, or because your bank did not accept a deposit."] },
      {
        heading: "Fees",
        lines: [
          "There is no fee to receive the card, to buy things with it, or to get cash from a teller at a bank that shows the card's network mark.",
          "Cash from an ATM inside the card's network is free. An ATM outside the network may charge its own fee.",
          "A replacement card sent by regular mail is free.",
        ],
      },
      { heading: "Your money", lines: ["Money on the card is yours and does not expire while the card account is open. Report a lost or stolen card right away by phone."] },
    ],
  },
};

export const MoneyNetworkDocument: FC<{ name: string }> = ({ name }) => {
  const doc = MONEY_NETWORK_DOCUMENTS[name]!;
  return (
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex, nofollow" />
        <title>{doc.title}</title>
        <style>{raw(CSS)}</style>
      </head>
      <body>
        <div class="gym-sim-banner" role="note" data-gym="simulation-banner">
          {SIM_NOTE} This text stands in for the processor's document and was written for this practice copy.
        </div>
        <main class="mn-page">
          <div class="mn-form">
            <h1>{doc.title}</h1>
            {doc.sections.map((section) => (
              <>
                <h2>{section.heading}</h2>
                <ul>
                  {section.lines.map((line) => (
                    <li>{line}</li>
                  ))}
                </ul>
              </>
            ))}
          </div>
        </main>
      </body>
    </html>
  );
};
