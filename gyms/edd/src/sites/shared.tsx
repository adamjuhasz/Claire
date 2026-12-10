/** Pieces the SDI Online route files share: guards, address fields, timeouts. */
import { US_STATES } from "@claire/edd-rules";
import type { FC } from "hono/jsx";
import type { Address, MyEddAccount, SdioProfile } from "../domain/types.ts";
import type { Checker } from "../domain/validate.ts";
import { field, type Ctx } from "../http/context.ts";
import { SelectQ, TextQ, type Errors, type Option, type Values } from "../views/layout.tsx";
import { challengeAddress } from "./myedd.tsx";

export const COUNTRIES: readonly Option[] = [
  ["United States", "United States"],
  ["Canada", "Canada"],
  ["Mexico", "Mexico"],
  ["Other", "Other"],
];

export const STATE_OPTIONS: readonly Option[] = US_STATES.map(([code, name]) => [code, `${code} - ${name}`] as const);

/** Logged in and past the verification code, or a redirect to the login page. */
export function requireAccount(c: Ctx): MyEddAccount | Response {
  const account = c.get("account");
  const session = c.get("session");
  if (!account) return c.redirect("/myedd/s/login", 303);
  if (!session.verified) return c.redirect(challengeAddress(account, session.data.stateToken), 303);
  return account;
}

/** As above, and with an SDI Online profile, or a redirect to registration. */
export function requireProfile(c: Ctx): { account: MyEddAccount; profile: SdioProfile } | Response {
  const account = requireAccount(c);
  if (account instanceof Response) return account;
  if (!account.sdio) return c.redirect("/DIAE/Pages/Public/ExternalUser/NewAccountRegOptions.aspx", 303);
  return { account, profile: account.sdio };
}

/** Real minutes until the idle warning and the timeout, for the page script. */
export function timeoutFor(c: Ctx): { minutes: number; warnAt: number } | undefined {
  const ep = c.get("ep");
  const scale = ep.clock.timeScale;
  if (scale <= 0) return undefined;
  const minutes = ep.faults.sessionTimeoutMinutes / scale;
  const warnAt = Math.max(0, (ep.faults.sessionTimeoutMinutes - ep.faults.sessionWarningMinutes) / scale);
  return { minutes, warnAt };
}

export const AddressQ: FC<{ prefix: string; values: Values; errors: Errors; country?: boolean; when?: string }> = ({
  prefix,
  values,
  errors,
  country = true,
  when,
}) => (
  <>
    {country ? <SelectQ name={`${prefix}country`} label="Country" required options={COUNTRIES} values={values} errors={errors} placeholder={null} when={when} /> : null}
    <TextQ name={`${prefix}line1`} label="Address 1" required values={values} errors={errors} maxlength={40} when={when} />
    <TextQ name={`${prefix}line2`} label="Address 2" values={values} errors={errors} maxlength={40} when={when} />
    <TextQ name={`${prefix}city`} label="City" required values={values} errors={errors} maxlength={30} when={when} />
    <SelectQ name={`${prefix}state`} label="State" required options={STATE_OPTIONS} values={values} errors={errors} when={when} />
    <TextQ name={`${prefix}zip`} label="ZIP Code" required values={values} errors={errors} maxlength={10} size="short" when={when} />
  </>
);

/** Validate the fields `AddressQ` renders. */
export function readAddress(c: Ctx, chk: Checker, prefix: string, what = ""): Address | undefined {
  const label = (name: string) => (what ? `${what} ${name}` : name);
  const country = field(c, `${prefix}country`) || "United States";
  const line1 = chk.text(`${prefix}line1`, field(c, `${prefix}line1`), label("Address 1"), { required: true, max: 40 });
  const line2 = chk.text(`${prefix}line2`, field(c, `${prefix}line2`), label("Address 2"), { max: 40 });
  const city = chk.text(`${prefix}city`, field(c, `${prefix}city`), label("City"), { required: true, max: 30, pattern: /^[A-Za-z .'-]+$/, patternHint: "can only contain letters" });
  let state: string | undefined;
  let zip: string | undefined;
  if (country === "United States") {
    state = chk.oneOf(`${prefix}state`, field(c, `${prefix}state`), US_STATES.map((s) => s[0]), label("State"));
    zip = chk.zip(`${prefix}zip`, field(c, `${prefix}zip`), label("ZIP Code"));
  } else {
    state = field(c, `${prefix}state`);
    zip = chk.text(`${prefix}zip`, field(c, `${prefix}zip`), label("Postal Code"), { required: true, max: 10 });
  }
  if (!line1 || !city || state === undefined || !zip) return undefined;
  return { country, line1, line2, city, state, zip };
}

export function addressValues(prefix: string, a: Partial<Address> | undefined): Values {
  if (!a) return { [`${prefix}country`]: "United States" };
  return {
    [`${prefix}country`]: a.country ?? "United States",
    [`${prefix}line1`]: a.line1,
    [`${prefix}line2`]: a.line2,
    [`${prefix}city`]: a.city,
    [`${prefix}state`]: a.state,
    [`${prefix}zip`]: a.zip,
  };
}
