// Loads a static resource into the page head once, as the platform's loader does.
// The link carries the same attributes, in the same order, as on the live page.
const loaded = new Map();

export function loadStyle(_component, url) {
  if (loaded.has(url)) return loaded.get(url);
  const done = new Promise((resolve, reject) => {
    const link = document.createElement("link");
    link.href = url;
    link.charset = "utf-8";
    link.type = "text/css";
    link.rel = "stylesheet";
    link.addEventListener("load", () => resolve());
    link.addEventListener("error", () => reject(new Error(`could not load ${url}`)));
    document.head.appendChild(link);
  });
  loaded.set(url, done);
  return done;
}

/** Static resource addresses, as `@salesforce/resourceUrl/<name>` resolves them. */
export const resourceUrl = {
  dropdown_ovrrides: "/resource/1773980442000/dropdown_ovrrides",
  custom_lightning_input_css: "/resource/1687340227000/custom_lightning_input_css",
  // No saved copy of the login page gives this folder's stamp; this one is a stand-in.
  ca_images_login: "/resource/1700000000000/ca_images_login",
};
