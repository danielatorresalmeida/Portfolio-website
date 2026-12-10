
/**
 * Torres Almeida Digital
 * Immersive interface preferences.
 */

(() => {
    "use strict";

    const root = document.documentElement;
    const preferences = window.TAPreferences;

    const button = document.createElement("button");

    button.id = "entry-theme-toggle";
    button.type = "button";
    button.className = "preference-control preference-theme";

    const themeController = preferences.connectTheme({
        button,
        attribute: "data-entry-theme"
    });

    function initialize() {
        const language = document.getElementById("language");

        if (!language) return;

        const controls = document.createElement("div");
        controls.className = "entry-header-controls";

        language.before(controls);
        controls.append(language, button);

        themeController.refresh();
    }

    const languageObserver = new MutationObserver(() => {
        themeController.refresh();
    });

    languageObserver.observe(root, {
        attributes: true,
        attributeFilter: ["lang"]
    });

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            initialize,
            { once: true }
        );
    } else {
        initialize();
    }
})();
