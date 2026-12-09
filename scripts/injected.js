(function () {

    "use strict";

    // ==========================================
    // CONFIGURACIÓN
    // ==========================================

    var HOME =
        "https://elsecu.github.io/TizenLiteBrowser/app/index.html";

    var SELECTOR =
        "a[href],button,input,select,textarea," +
        "summary,[onclick],[tabindex]," +
        "[role='button'],[role='link']," +
        "[role='menuitem'],[role='tab']," +
        "[role='option'],[role='checkbox']," +
        "[role='switch'],[role='combobox']," +
        "[contenteditable='true']";

    var MAX_SCAN = 1000;
    var MAX_CANDIDATES = 180;

    var SCROLL_STEP = 220;
    var MOVE_DELAY = 100;
    var RETURN_DELAY = 350;

    var selected = null;

    var oldOutline = "";
    var oldPriority = "";

    var lastMove = 0;
    var backTimer = null;
    var returning = false;


    // ==========================================
    // EVITAR INYECCIONES DUPLICADAS
    // ==========================================

    if (window.__tizenLiteBrowserInitialized ||
        window.top !== window.self ||
        location.href.split(/[?#]/)[0] === HOME) {

        return;

    }

    window.__tizenLiteBrowserInitialized = true;


    // ==========================================
    // CORRECCIÓN VISUAL DE SITIOS DE PRUEBA
    // ==========================================

    function fixRendering() {

        if (!/^example\.(com|org)$/.test(
            location.hostname
        ) || !document.body) {

            return;

        }

        document.documentElement.style.setProperty(
            "background-color",
            "#fff",
            "important"
        );

        document.body.style.setProperty(
            "background-color",
            "#fff",
            "important"
        );

        var nodes = document.querySelectorAll(
            "h1,h2,p"
        );

        for (var i = 0; i < nodes.length; i++) {

            nodes[i].style.setProperty(
                "color",
                "#000",
                "important"
            );

        }

    }


    // ==========================================
    // DETECTAR CAMPOS EDITABLES
    // ==========================================

    function editable(element) {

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

        return tag === "INPUT" &&
            !/^(button|submit|reset|checkbox|radio|image|range|file|color|hidden)$/i.test(
                element.type
            );

    }


    // ==========================================
    // VALIDACIÓN DE CANDIDATOS
    // ==========================================

    function eligible(element) {

        return element &&
            element.isConnected &&
            !element.matches(":disabled") &&
            !element.hidden &&
            !element.closest(
                "[aria-hidden='true']," +
                "[aria-disabled='true'],[inert]"
            );

    }


    // ==========================================
    // COMPROBAR VISIBILIDAD REAL
    // ==========================================

    function exposed(element, rect) {

        var left = Math.max(0, rect.left);
        var right = Math.min(
            innerWidth,
            rect.right
        );

        var top = Math.max(0, rect.top);
        var bottom = Math.min(
            innerHeight,
            rect.bottom
        );

        if (right <= left ||
            bottom <= top) {

            return false;

        }

        // Comprobar tres puntos del área visible.
        // Permite seleccionar elementos parcialmente
        // cubiertos cuando aún son accesibles.

        var y = (top + bottom) / 2;

        for (var i = 1; i <= 3; i++) {

            var x = left +
                (right - left) * i / 4;

            var hit = document.elementFromPoint(
                x,
                y
            );

            if (hit &&
                (hit === element ||
                 element.contains(hit))) {

                return true;

            }

        }

        return false;

    }


    // ==========================================
    // RESTAURAR SELECCIÓN ANTERIOR
    // ==========================================

    function clearSelection() {

        if (!selected) {
            return;
        }

        if (oldOutline) {

            selected.style.setProperty(
                "outline",
                oldOutline,
                oldPriority
            );

        } else {

            selected.style.removeProperty(
                "outline"
            );

        }

        selected = null;

    }


    // ==========================================
    // SELECCIONAR ELEMENTO
    // ==========================================

    function selectElement(element) {

        clearSelection();

        selected = element;

        oldOutline =
            element.style.getPropertyValue(
                "outline"
            );

        oldPriority =
            element.style.getPropertyPriority(
                "outline"
            );

        element.style.setProperty(
            "outline",
            "4px solid #60a5fa",
            "important"
        );

        element.scrollIntoView({

            block: "nearest",

            inline: "nearest"

        });

    }


    // ==========================================
    // DESPLAZAMIENTO
    // ==========================================

    function scrollPage(dx, dy) {

        dx *= SCROLL_STEP;
        dy *= SCROLL_STEP;

        var parent = selected ?
            selected.parentElement : null;

        while (parent &&
               parent !== document.body &&
               parent !== document.documentElement) {

            var style = getComputedStyle(parent);

            var x = parent.scrollLeft;
            var y = parent.scrollTop;

            if (dx &&
                /auto|scroll/.test(
                    style.overflowX
                )) {

                parent.scrollLeft += dx;

            }

            if (dy &&
                /auto|scroll/.test(
                    style.overflowY
                )) {

                parent.scrollTop += dy;

            }

            if (x !== parent.scrollLeft ||
                y !== parent.scrollTop) {

                clearSelection();

                return;

            }

            parent = parent.parentElement;

        }

        window.scrollBy(dx, dy);

        clearSelection();

    }


    // ==========================================
    // NAVEGACIÓN ESPACIAL OPTIMIZADA
    // ==========================================

    function move(code) {

        // Convertir la tecla en una dirección.

        var dx = code === 37 ? -1 :
                 code === 39 ? 1 : 0;

        var dy = code === 38 ? -1 :
                 code === 40 ? 1 : 0;

        var origin = null;

        if (eligible(selected)) {

            origin =
                selected.getBoundingClientRect();

            if (!exposed(selected, origin)) {

                clearSelection();

                origin = null;

            }

        } else {

            clearSelection();

        }

        var ox = origin ?
            origin.left + origin.width / 2 : 0;

        var oy = origin ?
            origin.top + origin.height / 2 : 0;

        var nodes = document.querySelectorAll(
            SELECTOR
        );

        var best = null;
        var bestScore = Infinity;

        var count = 0;

        // Recorrer candidatos sin almacenar
        // un arreglo permanente de elementos.

        for (var i = 0;
             i < nodes.length &&
             i < MAX_SCAN &&
             count < MAX_CANDIDATES;
             i++) {

            var element = nodes[i];

            if (element === selected ||
                !eligible(element)) {

                continue;

            }

            var rect =
                element.getBoundingClientRect();

            // Descartar primero por geometría.
            // Evitar consultas de estilo innecesarias.

            if (rect.width < 4 ||
                rect.height < 4 ||
                rect.right <= 0 ||
                rect.bottom <= 0 ||
                rect.left >= innerWidth ||
                rect.top >= innerHeight) {

                continue;

            }

            count++;

            var x =
                rect.left + rect.width / 2 - ox;

            var y =
                rect.top + rect.height / 2 - oy;

            var score;

            if (origin) {

                var primary = x * dx + y * dy;

                if (primary <= 5) {
                    continue;
                }

                var secondary = Math.abs(
                    x * dy - y * dx
                );

                score =
                    primary + secondary * 3;

            } else {

                // Primer elemento cercano
                // a la esquina superior izquierda.

                score = rect.top * 2 +
                    rect.left;

            }

            // Si no mejora al mejor candidato,
            // no necesitamos consultar sus estilos.

            if (score >= bestScore) {
                continue;
            }

            var style = getComputedStyle(element);

            if (style.visibility !== "visible" ||
                style.pointerEvents === "none" ||
                style.opacity === "0") {

                continue;

            }

            if (!exposed(element, rect)) {
                continue;
            }

            best = element;
            bestScore = score;

        }

        if (best) {

            selectElement(best);

        } else {

            scrollPage(dx, dy);

        }

    }


    // ==========================================
    // ACTIVAR ELEMENTO
    // ==========================================

    function activate() {

        if (!eligible(selected) ||
            !exposed(
                selected,
                selected.getBoundingClientRect()
            )) {

            move(40);

            return;

        }

        if (editable(selected)) {

            selected.focus();

        }

        if (typeof selected.click === "function") {

            selected.click();

        }

    }


    // ==========================================
    // CANCELAR RETROCESO PENDIENTE
    // ==========================================

    function cancelBack() {

        if (backTimer !== null) {

            clearTimeout(backTimer);

            backTimer = null;

        }

    }


    // ==========================================
    // REGRESAR DIRECTAMENTE AL LAUNCHER
    // ==========================================

    function goHome() {

        cancelBack();

        if (returning) {
            return;
        }

        returning = true;

        clearSelection();

        try {

            location.assign(HOME);

        } catch (error) {

            returning = false;

        }

    }


    // ==========================================
    // RETURN SIMPLE Y DOBLE
    // ==========================================

    function handleReturn() {

        var active = document.activeElement;

        if (editable(active)) {

            cancelBack();

            active.blur();

            return;

        }

        // Segunda pulsación:
        // cancelar retroceso y abrir launcher.

        if (backTimer !== null) {

            goHome();

            return;

        }

        // Primera pulsación:
        // esperar para detectar una segunda.

        backTimer = setTimeout(function () {

            backTimer = null;

            clearSelection();

            if (history.length <= 1) {

                goHome();

                return;

            }

            try {

                history.back();

            } catch (error) {

                goHome();

            }

        }, RETURN_DELAY);

    }


    // ==========================================
    // EVENTOS DEL CONTROL REMOTO
    // ==========================================

    function onKey(event) {

        var code = event.keyCode;

        if (code === 10009 || code === 27) {

            event.preventDefault();

            event.stopImmediatePropagation();

            if (!event.repeat) {

                handleReturn();

            }

            return;

        }

        if (editable(document.activeElement) ||
            event.isComposing) {

            return;

        }

        if (code >= 37 && code <= 40) {

            event.preventDefault();

            event.stopImmediatePropagation();

            cancelBack();

            var now = Date.now();

            if (now - lastMove < MOVE_DELAY) {
                return;
            }

            lastMove = now;

            move(code);

        } else if (code === 13) {

            event.preventDefault();

            event.stopImmediatePropagation();

            cancelBack();

            if (!event.repeat) {

                activate();

            }

        }

    }


    // ==========================================
    // INICIALIZACIÓN
    // ==========================================

    document.addEventListener(
        "keydown",
        onKey,
        true
    );

    if (document.body) {

        fixRendering();

    } else {

        document.addEventListener(
            "DOMContentLoaded",
            fixRendering,
            { once: true }
        );

    }

    window.addEventListener(
        "pagehide",
        function () {

            cancelBack();

            clearSelection();

        }
    );

    window.addEventListener(
        "pageshow",
        function () {

            returning = false;

            lastMove = 0;

            cancelBack();

            clearSelection();

        }
    );

    window.addEventListener(
        "popstate",
        clearSelection
    );

}());