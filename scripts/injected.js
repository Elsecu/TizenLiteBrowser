(function () {

    "use strict";

    // ==========================================
    // CONFIGURACIÓN
    // ==========================================

    var LAUNCHER_URL =
        "https://elsecu.github.io/TizenLiteBrowser/app/index.html";

    var KEY = {
        LEFT: 37,
        UP: 38,
        RIGHT: 39,
        DOWN: 40,
        ENTER: 13,
        RETURN: 10009,
        ESCAPE: 27
    };

    // Elementos interactivos admitidos.

    var SELECTOR =
        "a[href],button,input,select,textarea," +
        "[role='button'],[role='link']," +
        "[tabindex],[contenteditable='true']";

    // Limitar el trabajo por pulsación.

    var MAX_CANDIDATES = 300;
    var MAX_SCAN = 1000;
    var SCROLL_STEP = 220;

    var selected = null;
    var previousOutline = "";
    var previousPriority = "";
    var returning = false;
    var lastMove = 0;


    // ==========================================
    // EVITAR INYECCIONES DUPLICADAS
    // ==========================================

    if (window.__tizenLiteBrowserInitialized) {
        return;
    }

    window.__tizenLiteBrowserInitialized = true;

    // Trabajar únicamente en el documento principal.

    if (window.top !== window.self) {
        return;
    }

    // No interferir con nuestro launcher.

    if (window.location.href.split(/[?#]/)[0] ===
        LAUNCHER_URL) {

        return;
    }


    // ==========================================
    // CORRECCIÓN VISUAL DE DOMINIOS DE PRUEBA
    // ==========================================

    function fixTestRendering() {

        var host = window.location.hostname;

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
            "h1,h2,p"
        );

        for (var i = 0; i < elements.length; i++) {

            elements[i].style.setProperty(
                "color",
                "#000000",
                "important"
            );

        }

    }


    // ==========================================
    // VALIDACIÓN DE ELEMENTOS
    // ==========================================

    function isEditable(element) {

        if (!element) {
            return false;
        }

        if (element.isContentEditable) {
            return true;
        }

        var tag = element.tagName;

        if (tag === "TEXTAREA" ||
            tag === "SELECT") {

            return true;
        }

        if (tag !== "INPUT") {
            return false;
        }

        var type = element.type;

        return !/^(button|submit|reset|checkbox|radio|image|range|file|color|hidden)$/i.test(
            type
        );

    }


    function isVisible(element) {

        if (!element ||
            !element.isConnected ||
            element.disabled ||
            element.hidden ||
            element.getAttribute("aria-disabled") === "true" ||
            element.closest("[aria-hidden='true']")) {

            return false;
        }

        if (element.getAttribute("tabindex") === "-1" &&
            !element.matches(
                "a[href],button,input,select,textarea,[role='button'],[role='link']"
            )) {

            return false;
        }

        var rect = element.getBoundingClientRect();

        if (rect.width < 4 ||
            rect.height < 4) {

            return false;
        }

        var style = window.getComputedStyle(element);

        return (

            style.display !== "none" &&

            style.visibility !== "hidden" &&

            style.visibility !== "collapse" &&

            style.pointerEvents !== "none" &&

            style.opacity !== "0"

        );

    }


    // ==========================================
    // CANDIDATOS DE NAVEGACIÓN
    // ==========================================

    function getCandidates() {

        var nodes = document.querySelectorAll(
            SELECTOR
        );

        var result = [];

        var width = window.innerWidth;
        var height = window.innerHeight;

        for (var i = 0;
             i < nodes.length &&
             i < MAX_SCAN &&
             result.length < MAX_CANDIDATES;
             i++) {

            var element = nodes[i];

            if (!isVisible(element)) {
                continue;
            }

            var rect =
                element.getBoundingClientRect();

            // Considerar únicamente elementos
            // próximos al área visible.

            if (rect.bottom < -height ||
                rect.top > height * 2 ||
                rect.right < -width ||
                rect.left > width * 2) {

                continue;
            }

            result.push({

                element: element,

                x: rect.left + rect.width / 2,

                y: rect.top + rect.height / 2,

                visible:
                    rect.bottom > 0 &&
                    rect.right > 0 &&
                    rect.top < height &&
                    rect.left < width

            });

        }

        return result;

    }


    // ==========================================
    // INDICADOR VISUAL DE SELECCIÓN
    // ==========================================

    function clearSelection() {

        if (!selected) {
            return;
        }

        // Restaurar el estilo original del sitio.

        if (previousOutline) {

            selected.style.setProperty(
                "outline",
                previousOutline,
                previousPriority
            );

        } else {

            selected.style.removeProperty(
                "outline"
            );

        }

        selected = null;
        previousOutline = "";
        previousPriority = "";

    }


    function selectElement(element) {

        if (!element ||
            !element.isConnected) {

            return;
        }

        clearSelection();

        selected = element;

        previousOutline =
            element.style.getPropertyValue(
                "outline"
            );

        previousPriority =
            element.style.getPropertyPriority(
                "outline"
            );

        element.style.setProperty(
            "outline",
            "4px solid #60a5fa",
            "important"
        );

        // No enfocar automáticamente campos de texto.
        // Así evitamos abrir el teclado al recorrerlos.

        element.scrollIntoView({

            block: "nearest",

            inline: "nearest"

        });

    }


    // ==========================================
    // NAVEGACIÓN ESPACIAL
    // ==========================================

    function moveSelection(code) {

        var candidates = getCandidates();

        if (!selected ||
            !isVisible(selected)) {

            clearSelection();

            // Elegir el primer elemento visible.

            for (var j = 0;
                 j < candidates.length;
                 j++) {

                if (candidates[j].visible) {

                    selectElement(
                        candidates[j].element
                    );

                    return;
                }

            }

            scrollPage(code);

            return;
        }

        var rect =
            selected.getBoundingClientRect();

        var x = rect.left + rect.width / 2;
        var y = rect.top + rect.height / 2;

        var best = null;
        var bestScore = Infinity;

        for (var i = 0;
             i < candidates.length;
             i++) {

            var item = candidates[i];

            if (item.element === selected) {
                continue;
            }

            var dx = item.x - x;
            var dy = item.y - y;

            var primary;
            var secondary;

            switch (code) {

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

            // Descartar elementos en la
            // dirección contraria.

            if (primary <= 5) {
                continue;
            }

            // Favorecer candidatos alineados.

            var score =
                primary + secondary * 3;

            // Preferir candidatos visibles.

            if (!item.visible) {

                score += 100;

            }

            if (score < bestScore) {

                bestScore = score;
                best = item.element;

            }

        }

        if (best) {

            selectElement(best);

        } else {

            scrollPage(code);

        }

    }


    // ==========================================
    // DESPLAZAMIENTO DE PÁGINA
    // ==========================================

    function scrollPage(code) {

        var dx = 0;
        var dy = 0;

        switch (code) {

            case KEY.LEFT:

                dx = -SCROLL_STEP;
                break;

            case KEY.RIGHT:

                dx = SCROLL_STEP;
                break;

            case KEY.UP:

                dy = -SCROLL_STEP;
                break;

            case KEY.DOWN:

                dy = SCROLL_STEP;
                break;

        }

        // Buscar primero un contenedor desplazable.

        var parent = selected ?
            selected.parentElement : null;

        while (parent &&
               parent !== document.body &&
               parent !== document.documentElement) {

            var style =
                window.getComputedStyle(parent);

            var vertical =
                dy !== 0 &&
                /auto|scroll/.test(style.overflowY) &&
                parent.scrollHeight >
                parent.clientHeight;

            var horizontal =
                dx !== 0 &&
                /auto|scroll/.test(style.overflowX) &&
                parent.scrollWidth >
                parent.clientWidth;

            if (vertical || horizontal) {

                var oldX = parent.scrollLeft;
                var oldY = parent.scrollTop;

                parent.scrollLeft += dx;
                parent.scrollTop += dy;

                if (oldX !== parent.scrollLeft ||
                    oldY !== parent.scrollTop) {

                    clearSelection();

                    return;
                }

            }

            parent = parent.parentElement;

        }

        // Si no existe un contenedor adecuado,
        // desplazar el documento principal.

        window.scrollBy(dx, dy);

        clearSelection();

    }


    // ==========================================
    // ACTIVAR ELEMENTOS
    // ==========================================

    function activateSelection() {

        if (!selected ||
            !isVisible(selected)) {

            moveSelection(KEY.DOWN);

            return;
        }

        if (isEditable(selected)) {

            // Intentar activar el teclado nativo.

            selected.focus();

            selected.click();

            return;
        }

        // Ejecutar la acción HTML correspondiente.

        if (typeof selected.click === "function") {

            selected.click();

        }

    }


    // ==========================================
    // REGRESAR AL LAUNCHER
    // ==========================================

    function returnToLauncher() {

        if (returning) {
            return;
        }

        returning = true;

        clearSelection();

        try {

            window.location.assign(
                LAUNCHER_URL
            );

        } catch (error) {

            returning = false;

        }

    }


    // ==========================================
    // CONTROL REMOTO
    // ==========================================

    function handleKeyDown(event) {

        var code = event.keyCode;

        var active = document.activeElement;

        // Return conserva su función de recuperación.

        if (code === KEY.RETURN ||
            code === KEY.ESCAPE) {

            event.preventDefault();
            event.stopImmediatePropagation();

            if (event.repeat) {
                return;
            }

            // Si estamos editando texto,
            // intentar cerrar primero la edición.

            if (isEditable(active)) {

                active.blur();

                return;
            }

            returnToLauncher();

            return;
        }

        // No interceptar teclas mientras se
        // introduce texto o se utiliza el teclado.

        if (isEditable(active) ||
            event.isComposing) {

            return;
        }

        switch (code) {

            case KEY.LEFT:
            case KEY.RIGHT:
            case KEY.UP:
            case KEY.DOWN:

                event.preventDefault();
                event.stopImmediatePropagation();

                // Limitar repeticiones excesivas
                // al mantener presionada una flecha.

                var now = Date.now();

                if (now - lastMove < 100) {
                    return;
                }

                lastMove = now;

                moveSelection(code);

                break;

            case KEY.ENTER:

                event.preventDefault();
                event.stopImmediatePropagation();

                if (!event.repeat) {

                    activateSelection();

                }

                break;

        }

    }


    // ==========================================
    // INICIALIZACIÓN
    // ==========================================

    document.addEventListener(

        "keydown",

        handleKeyDown,

        true

    );

    if (document.body) {

        fixTestRendering();

    } else {

        document.addEventListener(

            "DOMContentLoaded",

            fixTestRendering,

            { once: true }

        );

    }

    window.addEventListener(

        "pageshow",

        function () {

            returning = false;

            clearSelection();

        }

    );

}());