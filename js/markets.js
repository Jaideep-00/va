(() => {
    "use strict";

    const TIMEOUT_MS = 10000;

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, (char) => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);
    }

    async function fetchJSON(url) {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

        try {
            const response = await fetch(url, {
                signal: controller.signal,
                headers: { "Accept": "application/json" }
            });

            if (!response.ok) {
                throw new Error(`Market data request failed: ${response.status}`);
            }

            const data = await response.json();
            if (data === null || typeof data !== "object") {
                throw new Error("Invalid market data response.");
            }
            return data;
        } finally {
            clearTimeout(timeout);
        }
    }

    function showMarketError(message) {
        const status = document.querySelector(
            "#market-status, [data-market-status]"
        );
        if (status) {
            status.textContent = message;
            status.setAttribute("role", "status");
        }
    }

    // Safe utility functions for existing market-page code.
    window.VeridianMarketSafety = Object.freeze({
        escapeHTML,
        fetchJSON,
        showMarketError
    });

    // Keep the page usable if a third-party API is unavailable.
    window.addEventListener("unhandledrejection", (event) => {
        console.error("Market data error:", event.reason);
        showMarketError(
            "Live market data is temporarily unavailable. Please try again later."
        );
    });
})();
