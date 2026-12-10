// Compile the myEDD Lightning Web Components (the gym's own source, authored to
// match the live site) into one browser bundle, using Salesforce's open-source
// LWC compiler. The output is served by the gym at /myedd/static/app.js.
//
// This is the real LWC framework, the same one the live site runs. Each component's
// script and template under modules/ is written here, to give the live markup and
// behaviour. Each component's stylesheet is the one the live page applies to it.
import { build } from "esbuild";
import { transform } from "@lwc/compiler";
import { readFileSync, mkdirSync } from "node:fs";
import { dirname, resolve, basename } from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = dirname(fileURLToPath(import.meta.url));
const MODULES = resolve(root, "modules");
const engineDom = require.resolve("@lwc/engine-dom");

const lwcPlugin = {
  name: "lwc",
  setup(b) {
    b.onResolve({ filter: /^lwc$/ }, () => ({ path: engineDom }));
    // `c/<name>` is the site's own namespace; `lightning/<name>` holds the few base
    // components the pages use, written here to give the same markup.
    b.onResolve({ filter: /^(c|lightning)\// }, (a) => {
      const [ns, name] = a.path.split("/");
      return { path: resolve(MODULES, ns, name, name + ".js") };
    });
    // A `.scoped.css` import with no file on disk means "no light-dom stylesheet".
    b.onResolve({ filter: /\.scoped\.css/ }, () => ({ path: "empty-scoped", namespace: "lwc-empty" }));
    b.onLoad({ filter: /.*/, namespace: "lwc-empty" }, () => ({ contents: "export default undefined;", loader: "js" }));

    b.onLoad({ filter: /modules[/\\](c|lightning)[/\\].*\.(js|html|css)$/ }, async (a) => {
      const src = readFileSync(a.path, "utf8");
      const name = basename(dirname(a.path));
      const namespace = basename(dirname(dirname(a.path)));
      const { code } = await transform(src, a.path, { name, namespace });
      return { contents: code, loader: "js", resolveDir: dirname(a.path) };
    });
  },
};

mkdirSync(resolve(root, "../src/public/myedd"), { recursive: true });
const result = await build({
  entryPoints: [resolve(root, "entry.js")],
  bundle: true,
  format: "iife",
  outfile: resolve(root, "../src/public/myedd/app.js"),
  plugins: [lwcPlugin],
  define: { "process.env.NODE_ENV": '"production"' },
  legalComments: "none",
  logLevel: "warning",
});
console.log("myedd-app built:", result.errors.length ? "FAILED" : "ok");
if (result.errors.length) process.exit(1);
