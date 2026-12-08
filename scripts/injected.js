(function () {

    "use strict";

    var LAUNCHER_URL =
        "https://elsecu.github.io/TizenLiteBrowser/app/index.html";

    var KEY_RETURN = 10009;
    var KEY_ESCAPE = 27;

    var returning = false;


    // Evitar inicializaciones duplicadas.

    if (window.__tizenLiteBrowserInitialized) {
        return;
    }

    window.__tizenLiteBrowserInitialized = true;


    // =========================
    // DETECTAR NUESTRO LAUNCHER
    // =========================

    function isLauncher() {

        return (

            window.location.protocol === "https:" &&

            window.location.hostname ===
                "elsecu.github.io" &&

            window.location.pathname ===
                "/TizenLiteBrowser/app/index.html"

        );

    }


    // =========================
    // CORRECCIÓN DE RENDERIZADO
    // =========================

    function fixTestRendering() {

        var host = window.location.hostname;

        // Aplicar únicamente la corrección que
        // validamos durante la etapa 1.

        if (host !== "example.com" &&
            host !== "example.org") {

            return;
        }

        if (!document.body) {
            return;
        }

        document.documentElement.style.setProperty(

            "background-color",

            "#ffffff",

            "important"

        );

        document.body.style.setProperty(

            "background-color",

            "#ffffff",

            "important"

        );

        var elements = document.querySelectorAll(

            "h1, h2, p"

        );

        for (var i = 0; i < elements.length; i++) {

            elements[i].style.setProperty(

                "color",

                "#000000",

                "important"

            );

        }

    }


    // =========================
    // REGRESAR AL LAUNCHER
    // =========================

    function returnToLauncher() {

        if (returning) {
            return;
        }

        returning = true;

        try {

            window.location.assign(LAUNCHER_URL);

        } catch (error) {

            returning = false;

        }

    }


    // =========================
    // CONTROL REMOTO
    // =========================

    function handleKeyDown(event) {

        var code = event.keyCode;

        if (code !== KEY_RETURN &&
            code !== KEY_ESCAPE) {

            return;
        }

        event.preventDefault();

        event.stopImmediatePropagation();

        if (!event.repeat) {

            returnToLauncher();

        }

    }


    // =========================
    // INICIALIZACIÓN
    // =========================

    // No interferir con el teclado, los botones
    // ni el foco de nuestro propio launcher.

    if (isLauncher()) {
        return;
    }

    // Capturar Return en páginas externas.

    document.addEventListener(

        "keydown",

        handleKeyDown,

        true

    );

    // Aplicar corrección visual cuando exista el DOM.

    if (document.body) {

        fixTestRendering();

    } else {

        document.addEventListener(

            "DOMContentLoaded",

            fixTestRendering,

            { once: true }

        );

    }

    // Recuperar el estado si el navegador restaura
    // una página externa desde su caché.

    window.addEventListener(

        "pageshow",

        function () {

            returning = false;

        }

    );

}());