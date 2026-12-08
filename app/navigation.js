(function () {

    "use strict";

    var KEY = {

        LEFT: 37,

        UP: 38,

        RIGHT: 39,

        DOWN: 40,

        ENTER: 13,

        RETURN: 10009,

        ESCAPE: 27

    };

    var initialized = false;
    var settings = null;


    // Obtener los elementos interactivos visibles.

    function getElements() {

        var nodes = document.querySelectorAll(
            ".focusable"
        );

        var result = [];

        for (var i = 0; i < nodes.length; i++) {

            var element = nodes[i];

            if (element.disabled ||
                element.hidden ||
                element.getClientRects().length === 0) {

                continue;
            }

            result.push(element);

        }

        return result;

    }


    // Calcular el centro de un elemento.

    function getCenter(element) {

        var rect = element.getBoundingClientRect();

        return {

            x: rect.left + rect.width / 2,

            y: rect.top + rect.height / 2

        };

    }


    // Colocar el foco y mostrar el elemento.

    function focusElement(element) {

        if (!element || element.disabled) {
            return false;
        }

        element.focus();

        if (element.scrollIntoView) {

            element.scrollIntoView({

                block: "nearest",

                inline: "nearest"

            });

        }

        return true;

    }


    // Recuperar un elemento mediante su ID de foco.

    function focusById(id) {

        var elements = getElements();

        for (var i = 0; i < elements.length; i++) {

            if (elements[i].getAttribute(
                "data-focus-id"
            ) === id) {

                return focusElement(elements[i]);

            }

        }

        // Si el elemento ya no existe,
        // regresar al primer elemento disponible.

        if (elements.length > 0) {

            return focusElement(elements[0]);

        }

        return false;

    }


    // Obtener el identificador del elemento actual.

    function getFocusId() {

        var active = document.activeElement;

        if (!active) {
            return "address";
        }

        return active.getAttribute(
            "data-focus-id"
        ) || "address";

    }


    // Buscar el mejor elemento en una dirección.

    function moveFocus(direction) {

        var elements = getElements();

        if (elements.length === 0) {
            return;
        }

        var current = document.activeElement;

        if (elements.indexOf(current) === -1) {

            focusElement(elements[0]);

            return;
        }

        var origin = getCenter(current);

        var best = null;
        var bestScore = Infinity;

        for (var i = 0; i < elements.length; i++) {

            var candidate = elements[i];

            if (candidate === current) {
                continue;
            }

            var center = getCenter(candidate);

            var dx = center.x - origin.x;
            var dy = center.y - origin.y;

            var primary;
            var secondary;

            switch (direction) {

                case KEY.LEFT:

                    primary = -dx;
                    secondary = Math.abs(dy);

                    break;

                case KEY.RIGHT:

                    primary = dx;
                    secondary = Math.abs(dy);

                    break;

                case KEY.UP:

                    primary = -dy;
                    secondary = Math.abs(dx);

                    break;

                case KEY.DOWN:

                    primary = dy;
                    secondary = Math.abs(dx);

                    break;

                default:

                    continue;

            }

            // Ignorar elementos situados en
            // la dirección contraria.

            if (primary <= 5) {
                continue;
            }

            // Favorecer elementos alineados
            // con la dirección seleccionada.

            var score = primary + secondary * 3;

            if (score < bestScore) {

                bestScore = score;
                best = candidate;

            }

        }

        if (best) {

            focusElement(best);

        }

    }


    // Procesar teclas del control remoto.

    function handleKeyDown(event) {

        var code = event.keyCode;

        // No interferir con la edición de texto
        // ni con el teclado virtual.

        if (settings.isEditing()) {

            if (code === KEY.RETURN ||
                code === KEY.ESCAPE) {

                event.preventDefault();
                event.stopPropagation();

                settings.onFinishEditing();

            }

            return;

        }

        switch (code) {

            case KEY.LEFT:
            case KEY.RIGHT:
            case KEY.UP:
            case KEY.DOWN:

                event.preventDefault();
                event.stopPropagation();

                moveFocus(code);

                break;

            case KEY.ENTER:

                event.preventDefault();
                event.stopPropagation();

                if (event.repeat) {
                    return;
                }

                var active = document.activeElement;

                if (active &&
                    active.id === "address") {

                    settings.onStartEditing();

                } else if (
                    getElements().indexOf(active) !== -1
                ) {

                    active.click();

                }

                break;

            case KEY.RETURN:
            case KEY.ESCAPE:

                // En el launcher, permitir que
                // TizenBrew gestione Return.

                if (settings.onReturn) {

                    settings.onReturn(event);

                }

                break;

        }

    }


    // Inicializar una sola vez.

    function init(options) {

        if (initialized) {
            return;
        }

        settings = options;

        document.addEventListener(

            "keydown",

            handleKeyDown

        );

        initialized = true;

    }


    window.TizenLiteNavigation = {

        init: init,

        focusById: focusById,

        focusElement: focusElement,

        getFocusId: getFocusId

    };

}());