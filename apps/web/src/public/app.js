/*
 * Claire: the small things a page does by itself.
 *
 * Every page works without this file. With it, a choice moves on when it is
 * tapped, a photo goes up with a meter, numbers get their dashes, and the
 * case page shows news as it comes.
 */
(() => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.classList.add("js");

  /* Going back slides the other way. The page that is left says so to the page that comes. */
  addEventListener("pagereveal", (event) => {
    if (!event.viewTransition) return;
    if (sessionStorage.getItem("claire-back") === "1") event.viewTransition.types.add("back");
    sessionStorage.removeItem("claire-back");
  });
  addEventListener("popstate", () => sessionStorage.setItem("claire-back", "1"));

  const ready = (run) => (document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", run) : run());

  /* A toast leaves by its animation. With motion off there is none, so it is taken away here after the same four seconds. */
  if (calm) ready(() => setTimeout(() => document.querySelectorAll(".toast").forEach((toast) => toast.remove()), 4000));

  const digits = (text) => text.replace(/\D/g, "");
  const shapes = {
    ssn: (text) => {
      const d = digits(text).slice(0, 9);
      return [d.slice(0, 3), d.slice(3, 5), d.slice(5)].filter(Boolean).join("-");
    },
    tel: (text) => {
      const d = digits(text).replace(/^1(?=\d{10})/, "").slice(0, 10);
      if (d.length < 4) return d;
      if (d.length < 7) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
      return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
    },
    code: (text) => digits(text).slice(0, 6),
  };

  function wire(root) {
    /* A pressed button shows it is working, and cannot be pressed twice. */
    for (const form of root.querySelectorAll("form")) {
      if (form.dataset.wired) continue;
      form.dataset.wired = "1";
      form.addEventListener("submit", (event) => {
        if (form.dataset.sent) return event.preventDefault();
        form.dataset.sent = "1";
        const button = event.submitter ?? form.querySelector("button[type=submit], button:not([type])");
        button?.classList.add("is-busy");
        // If the page comes back from the browser's cache, the button must work again.
        addEventListener("pageshow", () => {
          delete form.dataset.sent;
          button?.classList.remove("is-busy");
        });
      });
    }

    /* One tap answers a question with one choice. */
    for (const form of root.querySelectorAll("form[data-auto]")) {
      form.addEventListener("change", (event) => {
        if (!(event.target instanceof HTMLInputElement) || event.target.type !== "radio") return;
        setTimeout(() => form.requestSubmit(), calm ? 0 : 380);
      });
    }

    /* "None of these" and the others do not go together. */
    for (const none of root.querySelectorAll("input[data-none]")) {
      const others = [...none.form.querySelectorAll(`input[name="${none.name}"]`)].filter((each) => each !== none);
      none.addEventListener("change", () => none.checked && others.forEach((each) => (each.checked = false)));
      others.forEach((each) => each.addEventListener("change", () => each.checked && (none.checked = false)));
    }

    /* Numbers get their dashes as they are typed. */
    for (const input of root.querySelectorAll("input[data-shape]")) {
      const shape = shapes[input.dataset.shape];
      if (!shape) continue;
      input.addEventListener("input", () => {
        const end = input.selectionStart === input.value.length;
        input.value = shape(input.value);
        if (end) input.setSelectionRange(input.value.length, input.value.length);
        if (input.dataset.shape === "code" && input.value.length === 6 && input.form?.dataset.autocode !== undefined) input.form.requestSubmit();
      });
    }

    /* Show or hide what was typed into a locked field. */
    for (const eye of root.querySelectorAll("button.eye")) {
      eye.addEventListener("click", () => {
        const input = eye.parentElement.querySelector("input");
        const show = input.type === "password";
        input.type = show ? "text" : "password";
        eye.setAttribute("aria-pressed", String(show));
        input.focus();
      });
    }

    /* A photo goes up as soon as it is picked. */
    for (const drop of root.querySelectorAll(".drop")) {
      const input = drop.querySelector("input[type=file]");
      const form = drop.closest("form");
      const say = drop.querySelector("b");
      const ask = say?.textContent ?? "";
      /* What the site said was wrong with a photo: the line on the page it sent back, or its one line of text. */
      const refusal = (request) => {
        const text = request.responseText || "";
        if (!/html/.test(request.getResponseHeader("content-type") || "")) return text.trim().slice(0, 300);
        return new DOMParser().parseFromString(text, "text/html").querySelector(".problem span")?.textContent?.trim() ?? "";
      };
      const send = (file) => {
        if (!file) return;
        const preview = drop.querySelector(".preview");
        if (preview && file.type.startsWith("image/") && !/hei[cf]/.test(file.type)) preview.src = URL.createObjectURL(file);
        drop.classList.add("sending");
        if (say) say.textContent = "Sending your photo";
        const body = new FormData();
        body.append(input.name, file);
        const request = new XMLHttpRequest();
        request.open("POST", form.action);
        request.upload.addEventListener("progress", (event) => event.lengthComputable && drop.style.setProperty("--p", String(Math.round((event.loaded / event.total) * 100))));
        request.addEventListener("load", () => {
          // When the site took the photo it sends her on. When it did not, it answers with what was wrong, and that
          // is shown here: the address it answered at takes a photo and has no page to go to.
          if (request.status >= 200 && request.status < 300) return go(request.responseURL || location.href);
          drop.classList.remove("sending");
          drop.style.removeProperty("--p");
          if (preview) preview.removeAttribute("src");
          if (say) say.textContent = ask;
          input.value = "";
          let problem = form.querySelector(".problem");
          if (!problem) {
            problem = document.createElement("p");
            problem.className = "problem";
            problem.setAttribute("role", "alert");
            problem.append(document.createElement("span"));
            drop.after(problem);
          }
          (problem.querySelector("span") ?? problem).textContent = refusal(request) || "That did not go through. Please try again.";
        });
        request.addEventListener("error", () => form.submit());
        request.send(body);
      };
      input.addEventListener("change", () => send(input.files[0]));
      for (const name of ["dragenter", "dragover"]) drop.addEventListener(name, (event) => (event.preventDefault(), drop.classList.add("over")));
      for (const name of ["dragleave", "drop"]) drop.addEventListener(name, () => drop.classList.remove("over"));
      drop.addEventListener("drop", (event) => {
        event.preventDefault();
        send(event.dataTransfer?.files[0]);
      });
    }

    /* Back links say they go back, so the page slides the other way. */
    for (const back of root.querySelectorAll("a.back")) back.addEventListener("click", () => sessionStorage.setItem("claire-back", "1"));

    /* Open the form for telling us the baby is here. */
    for (const opener of root.querySelectorAll("[data-open]")) {
      opener.addEventListener("click", () => {
        const card = opener.closest(opener.dataset.open);
        card?.classList.add("open");
        card?.querySelector("input, select")?.focus();
      });
    }

    /* Show a secret to its owner, for a short while. */
    for (const button of root.querySelectorAll("button[data-reveal]")) {
      button.addEventListener("click", async () => {
        const out = document.getElementById(button.dataset.out);
        const response = await fetch(button.dataset.reveal, { headers: { accept: "application/json" } });
        if (!response.ok || !out) return;
        out.textContent = (await response.json()).value;
        button.hidden = true;
        setTimeout(() => {
          out.textContent = "••••••••••";
          button.hidden = false;
        }, 30_000);
      });
    }

    for (const talk of root.querySelectorAll(".talk")) talk.scrollTop = talk.scrollHeight;
  }

  /** Go to a page, with the same soft change as a link. */
  function go(url) {
    location.assign(url);
  }

  /* A paper is being read: look again every second, and move on when it is done. */
  function watchReading() {
    const waiting = document.querySelector("[data-reading]");
    if (!waiting) return;
    const look = async () => {
      try {
        const response = await fetch(waiting.dataset.reading, { headers: { accept: "application/json" } });
        if (response.ok && (await response.json()).status !== "reading") return location.reload();
      } catch {
        /* The next look may work. */
      }
      setTimeout(look, 1000);
    };
    setTimeout(look, 900);
  }

  /* The case page asks for news every few seconds and changes only what changed. */
  function watchCase() {
    const live = document.querySelector("[data-live]");
    if (!live) return;
    let seen = new Set([...live.querySelectorAll(".say")].map((each) => each.dataset.id));
    const busy = () => {
      const at = document.activeElement;
      return live.querySelector(".baby.open") || (at && live.contains(at) && /^(INPUT|TEXTAREA|SELECT)$/.test(at.tagName)) || [...live.querySelectorAll("input:not([type=hidden]):not([type=radio]), textarea")].some((each) => each.value);
    };
    const look = async () => {
      if (!document.hidden && !busy()) {
        try {
          const response = await fetch(live.dataset.live, { headers: { accept: "text/html" } });
          if (response.status === 401 || response.redirected) return location.reload();
          const rev = response.headers.get("x-rev");
          if (response.ok && rev && rev !== live.dataset.rev) {
            const html = await response.text();
            const swap = () => {
              live.innerHTML = html;
              live.dataset.rev = rev;
              for (const each of live.querySelectorAll(".say")) if (!seen.has(each.dataset.id)) each.classList.add("new");
              seen = new Set([...live.querySelectorAll(".say")].map((each) => each.dataset.id));
              wire(live);
            };
            if (document.startViewTransition && !calm) document.startViewTransition(swap);
            else swap();
          }
        } catch {
          /* The next look may work. */
        }
      }
    };
    setInterval(look, 4000);
    document.addEventListener("visibilitychange", () => !document.hidden && look());
  }

  ready(() => {
    wire(document);
    watchReading();
    watchCase();
    const first = document.querySelector("[autofocus]");
    if (first && matchMedia("(pointer: fine)").matches) first.focus({ preventScroll: true });
  });
})();
