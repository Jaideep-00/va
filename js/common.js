(() => {
    "use strict";

    document.addEventListener("DOMContentLoaded", () => {
        const menuButton = document.querySelector(
            "[data-menu-toggle], .menu-toggle, #menu-toggle"
        );
        const navigation = document.querySelector(
            "[data-site-nav], .site-nav, #site-nav, nav"
        );

        if (!menuButton || !navigation) return;

        const closeMenu = () => {
            navigation.classList.remove("is-open", "active", "open");
            menuButton.setAttribute("aria-expanded", "false");
        };

        const toggleMenu = () => {
            const isOpen = menuButton.getAttribute("aria-expanded") === "true";
            navigation.classList.toggle("is-open", !isOpen);
            navigation.classList.toggle("active", !isOpen);
            menuButton.setAttribute("aria-expanded", String(!isOpen));
        };

        menuButton.setAttribute("aria-expanded", "false");
        menuButton.setAttribute("aria-controls",
            navigation.id || "site-navigation");
        if (!navigation.id) navigation.id = "site-navigation";

        menuButton.addEventListener("click", toggleMenu);

        navigation.addEventListener("click", (event) => {
            if (event.target.closest("a")) closeMenu();
        });

        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape") {
                closeMenu();
                menuButton.focus();
            }
        });

        document.addEventListener("click", (event) => {
            if (
                !navigation.contains(event.target) &&
                !menuButton.contains(event.target)
            ) {
                closeMenu();
            }
        });

        window.addEventListener("resize", () => {
            if (window.innerWidth > 900) closeMenu();
        });
    });
})();
