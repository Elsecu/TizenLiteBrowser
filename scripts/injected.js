(function () {

    "use strict";

    // Evitar una doble inicialización.
    if (window.__tizenLiteInjectionTest) {
        return;
    }

    window.__tizenLiteInjectionTest = true;

    var TEST_URL =
        "https://example.org/";

    var LAUNCHER_URL =
        "https://elsecu.github.io/TizenLiteBrowser/tests/injection.html";

    var panel = null;
    var status = null;

    // Actualizar el mensaje de diagnóstico.
    function setStatus(message) {

        if (status) {
            status.textContent = message;
        }

    }

    // Crear un panel ligero sobre la página.
    function createPanel() {

        panel = document.createElement("div");

        panel.id = "tizenlite-injection-test";

        panel.style.cssText =
            "position:fixed;" +
            "top:30px;" +
            "left:30px;" +
            "right:30px;" +
            "padding:24px;" +
            "background:#101318;" +
            "color:#ffffff;" +
            "border:4px solid #60a5fa;" +
            "font-family:Arial,sans-serif;" +
            "font-size:24px;" +
            "z-index:2147483647;" +
            "white-space:pre-wrap;";

        status = document.createElement("div");

        panel.appendChild(status);

        document.body.appendChild(panel);

        setStatus(
            "TizenLite: INYECCION CORRECTA\n\n" +
            "Dominio: " + window.location.hostname +
            "\n\n" +
            "Flechas: comprobar teclas\n" +
            "Enter: abrir example.org\n" +
            "Return: abrir launcher de prueba"
        );

    }

    // Detectar las teclas del control remoto.
    function handleKeyDown(event) {

        var code = event.keyCode;

        switch (code) {

            case 37:
            case 38:
            case 39:
            case 40:

                event.preventDefault();
                event.stopImmediatePropagation();

                setStatus(
                    "INYECCION CORRECTA\n" +
                    "Dominio: " +
                    window.location.hostname +
                    "\nUltima tecla: " + code +
                    "\nEnter: navegar" +
                    "\nReturn: regresar"
                );

                break;

            case 13:

                event.preventDefault();
                event.stopImmediatePropagation();

                if (!event.repeat) {
                    window.location.assign(TEST_URL);
                }

                break;

            case 10009:
            case 27:

                event.preventDefault();
                event.stopImmediatePropagation();

                if (!event.repeat) {
                    window.location.assign(
                        LAUNCHER_URL
                    );
                }

                break;

        }

    }

    // Inicializar cuando exista el body.
    function init() {

        createPanel();

        document.addEventListener(
            "keydown",
            handleKeyDown,
            true
        );

    }

    if (document.body) {

        init();

    } else {

        document.addEventListener(
            "DOMContentLoaded",
            init,
            { once: true }
        );

    }

}());