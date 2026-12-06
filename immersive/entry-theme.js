(() => {
    "use strict";

    const key = "resume-theme";
    const root = document.documentElement;
    const system = matchMedia("(prefers-color-scheme: dark)");

    function readPreference() {
        try {
            const value = localStorage.getItem(key);
            return ["light", "dark"].includes(value) ? value : null;
        } catch {
            return null;
        }
    }

    let preference = readPreference();
    let button;

    function updateButton() {
        if (!button) return;

        const dark = root.dataset.entryTheme === "dark";
        const pt = root.lang.toLowerCase().startsWith("pt");

        const label = dark
            ? (pt ? "Ativar tema claro" : "Switch to light theme")
            : (pt ? "Ativar tema escuro" : "Switch to dark theme");

        button.textContent = dark ? "\u2600" : "\u263E";
        button.setAttribute("aria-label", label);
        button.title = label;
    }

    function apply() {
        root.dataset.entryTheme =
            preference || (system.matches ? "dark" : "light");

        updateButton();
    }

    apply();

    function initialize() {
        const language = document.getElementById("language");
        if (!language) return;

        const controls = document.createElement("div");
        controls.className = "entry-header-controls";

        button = document.createElement("button");
        button.id = "entry-theme-toggle";
        button.type = "button";

        language.before(controls);
        controls.append(language, button);

        button.addEventListener("click", () => {
            preference = root.dataset.entryTheme === "dark"
                ? "light"
                : "dark";

            try {
                localStorage.setItem(key, preference);
            } catch {}

            apply();
        });

        new MutationObserver(updateButton).observe(root, {
            attributes: true,
            attributeFilter: ["lang"]
        });

        updateButton();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initialize);
    } else {
        initialize();
    }

    system.addEventListener("change", () => {
        if (!preference) apply();
    });

    window.addEventListener("storage", event => {
        if (event.key === key || event.key === null) {
            preference = readPreference();
            apply();
        }
    });

    window.addEventListener("pageshow", () => {
        preference = readPreference() || preference;
        apply();
    });
})();