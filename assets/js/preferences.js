/**
 * Torres Almeida Digital
 * Shared theme and language preferences.
 */

(() => {
    "use strict";

    const root = document.documentElement;

    const KEYS = Object.freeze({
        theme: "resume-theme",
        language: "portfolio-language",
        legacyLanguage: "resume-language"
    });

    const ICONS = Object.freeze({
        sun: `
            <circle cx="12" cy="12" r="4"/>
            <path d="M12 2v2M12 20v2
                M4.93 4.93l1.42 1.42
                M17.65 17.65l1.42 1.42
                M2 12h2M20 12h2
                M4.93 19.07l1.42-1.42
                M17.65 6.35l1.42-1.42"/>
        `,
        moon: `
            <path d="M20.9 13.35
                A9 9 0 0 1 10.65 3.1
                A9 9 0 1 0 20.9 13.35Z"/>
        `
    });

    function readStorage(key) {
        try {
            return localStorage.getItem(key);
        } catch {
            return undefined;
        }
    }

    function writeStorage(key, value) {
        try {
            localStorage.setItem(key, value);
        } catch {
            // Storage may be unavailable.
        }
    }

    function normalizeTheme(value) {
        return ["light", "dark"].includes(value)
            ? value
            : null;
    }

    function normalizeLanguage(value) {
        if (value === "pt-PT") return "pt-PT";

        if (value === "en" || value === "en-US") {
            return "en-US";
        }

        return null;
    }

    function readLanguage() {
        return normalizeLanguage(readStorage(KEYS.language))
            || normalizeLanguage(readStorage(KEYS.legacyLanguage))
            || "en-US";
    }

    function writeLanguage(value) {
        const language =
            normalizeLanguage(value) || "en-US";

        writeStorage(KEYS.language, language);

        writeStorage(
            KEYS.legacyLanguage,
            language === "pt-PT" ? "pt-PT" : "en"
        );

        return language;
    }

    function renderThemeButton(button, theme) {
        if (!button) return;

        const portuguese = root.lang === "pt-PT";
        const dark = theme === "dark";
        const icon = dark ? "sun" : "moon";

        const label = portuguese
            ? `Mudar para tema ${dark ? "claro" : "escuro"}`
            : `Switch to ${dark ? "light" : "dark"} theme`;

        button.classList.add(
            "preference-control",
            "preference-theme"
        );

        button.setAttribute("aria-label", label);
        button.setAttribute("aria-pressed", String(dark));
        button.title = label;

        if (button.querySelector("svg")?.dataset.icon === icon) {
            return;
        }

        button.innerHTML = `
            <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                width="20"
                height="20"
                fill="none"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
                focusable="false"
                data-icon="${icon}">
                ${ICONS[icon]}
            </svg>
        `;
    }

    function renderLanguageButton(button, value) {
        if (!button) return;

        const portuguese =
            normalizeLanguage(value) === "pt-PT";

        const label = portuguese
            ? "Mudar idioma para inglês"
            : "Switch language to European Portuguese";

        const textNode =
            button.querySelector(".pill-label") || button;

        button.classList.add(
            "preference-control",
            "preference-language"
        );

        textNode.textContent = portuguese ? "EN" : "PT";

        button.setAttribute("aria-label", label);
        button.title = label;
    }

    function connectTheme({
        button,
        attribute = "data-theme"
    } = {}) {
        const system =
            matchMedia("(prefers-color-scheme: light)");

        let preference =
            normalizeTheme(readStorage(KEYS.theme));

        function getTheme() {
            return preference
                || (system.matches ? "light" : "dark");
        }

        function refresh() {
            const theme = getTheme();

            root.setAttribute(attribute, theme);
            renderThemeButton(button, theme);

            return theme;
        }

        function setTheme(value) {
            const theme = normalizeTheme(value);

            if (!theme) return;

            preference = theme;

            writeStorage(KEYS.theme, theme);
            refresh();
        }

        function toggle() {
            setTheme(
                getTheme() === "dark"
                    ? "light"
                    : "dark"
            );
        }

        function synchronize() {
            const stored = readStorage(KEYS.theme);

            if (stored !== undefined) {
                preference = normalizeTheme(stored);
            }

            refresh();
        }

        function handleSystemChange() {
            if (!preference) refresh();
        }

        function handleStorage(event) {
            if (event.key === KEYS.theme || event.key === null) {
                synchronize();
            }
        }

        button?.addEventListener("click", toggle);

        system.addEventListener?.(
            "change",
            handleSystemChange
        );

        window.addEventListener("storage", handleStorage);
        window.addEventListener("pageshow", synchronize);

        refresh();

        return Object.freeze({
            getTheme,
            setTheme,
            refresh,

            destroy() {
                button?.removeEventListener("click", toggle);

                system.removeEventListener?.(
                    "change",
                    handleSystemChange
                );

                window.removeEventListener(
                    "storage",
                    handleStorage
                );

                window.removeEventListener(
                    "pageshow",
                    synchronize
                );
            }
        });
    }

    window.TAPreferences = Object.freeze({
        keys: KEYS,
        readLanguage,
        writeLanguage,
        normalizeLanguage,
        renderLanguageButton,
        connectTheme
    });
})();
