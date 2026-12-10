// Where the site lives on this host. The live components build site URLs through
// Salesforce's navigation service, which puts the site's base path in front of a
// "/s/..." address; the gym serves the site under /myedd, so this does the same.
const SITE_BASE = "/myedd";

/** The address of a site page, given the "/s/..." form the components use. */
export function siteUrl(path) {
  return SITE_BASE + path;
}

/** Leave for a site page in this tab, as the live components do. */
export function openSitePage(path) {
  window.open(siteUrl(path), "_self");
}

/** The value of a query parameter on the current address, or null. */
export function urlParam(name) {
  return new URL(window.location.href).searchParams.get(name);
}

/** The first part of the address hash, without the "#". */
export function hashState() {
  return (window.location.hash || "").replace(/^#/, "").split("&")[0];
}
