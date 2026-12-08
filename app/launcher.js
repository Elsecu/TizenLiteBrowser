(function () {

    "use strict";

    var Storage = window.TizenLiteStorage;
    var Navigation = window.TizenLiteNavigation;

    var BOOKMARKS_URL = "../bookmarks.json";
    var MAX_BOOKMARKS = 30;

    var address = document.getElementById("address");

    var form = document.getElementById(
        "address-form"
    );

    var bookmarksContainer = document.getElementById(
        "bookmarks"
    );

    var historyContainer = document.getElementById(
        "history"
    );

    var clearButton = document.getElementById(
        "clear-history"
    );

    var status = document.getElementById("status");

    var editing = false;
    var navigating = false;
    var confirmingClear = false;

    var pendingFocus = Storage.getFocus();


    // =========================
    // MENSAJES DE ESTADO
    // =========================

    function setStatus(message, error) {

        status.textContent = message;

        status.classList.toggle(
            "error",
            Boolean(error)
        );

    }


    // =========================
    // NAVEGACIÓN EXTERNA
    // =========================

    function openUrl(value) {

        if (navigating) {
            return;
        }

        var url = Storage.normalizeUrl(value);

        if (!url) {

            setStatus(
                "Introduce una dirección HTTP o HTTPS válida.",
                true
            );

            return;
        }

        navigating = true;

        finishEditing(false);

        Storage.saveFocus(
            Navigation.getFocusId()
        );

        var saved = Storage.addHistory(url);

        if (!saved) {

            setStatus(
                "No fue posible guardar el historial."
            );

        } else {

            setStatus("Abriendo: " + url);

        }

        try {

            // Navegación en el documento principal.
            // No utilizar iframes ni ventanas nuevas.

            window.location.assign(url);

        } catch (error) {

            navigating = false;

            setStatus(
                "Error al abrir la dirección.",
                true
            );

        }

    }


    // =========================
    // EDICIÓN DE DIRECCIONES
    // =========================

    function startEditing() {

        if (editing) {
        return;
        }

        // Quitar el foco antes de activar el modo edición.

        address.blur();

        editing = true;

        address.removeAttribute("readonly");

        address.classList.add("editing");

        address.focus();

        address.click();

        setStatus(
            "Introduce la dirección. Return para terminar."
        );

    }


    function finishEditing(restoreFocus) {

        if (!editing) {
            return;
        }

        editing = false;

        address.setAttribute("readonly", "readonly");

        address.classList.remove("editing");

        address.blur();

        if (restoreFocus !== false) {

            Navigation.focusById("open");

            setStatus(
                "Selecciona Abrir para visitar la página."
            );

        }

    }


    // =========================
    // CREACIÓN DE ELEMENTOS
    // =========================

    function createEmptyMessage(message) {

        var paragraph = document.createElement("p");

        paragraph.className = "empty-message";

        paragraph.textContent = message;

        return paragraph;

    }


    function createBookmark(item) {

        var button = document.createElement("button");

        button.type = "button";

        button.className =
            "focusable bookmark-button";

        button.setAttribute(
            "data-focus-id",
            "bookmark:" + item.url
        );

        button.setAttribute(
            "data-url",
            item.url
        );

        var name = document.createElement("span");

        name.className = "bookmark-name";

        name.textContent = item.name;

        var url = document.createElement("span");

        url.className = "bookmark-url";

        url.textContent = new URL(
            item.url
        ).hostname;

        button.appendChild(name);
        button.appendChild(url);

        return button;

    }


    // =========================
    // FAVORITOS
    // =========================

    function renderBookmarks(items) {

        bookmarksContainer.textContent = "";

        var fragment = document.createDocumentFragment();

        var seen = [];

        var count = 0;

        for (var i = 0;
             i < items.length &&
             count < MAX_BOOKMARKS;
             i++) {

            var item = items[i];

            if (!item ||
                typeof item.name !== "string") {

                continue;
            }

            var url = Storage.normalizeUrl(item.url);

            var name = item.name.trim().slice(0, 80);

            if (!url ||
                !name ||
                seen.indexOf(url) !== -1) {

                continue;
            }

            seen.push(url);

            fragment.appendChild(

                createBookmark({

                    name: name,

                    url: url

                })

            );

            count++;

        }

        if (count === 0) {

            fragment.appendChild(

                createEmptyMessage(
                    "No hay favoritos disponibles."
                )

            );

        }

        bookmarksContainer.appendChild(fragment);

    }


    function restoreBookmarkFocus() {

        // No robar el foco si el usuario ya comenzó
        // a navegar o editar mientras cargaba el JSON.

        if (!editing &&
            pendingFocus.indexOf("bookmark:") === 0 &&
            Navigation.getFocusId() === "address") {

            Navigation.focusById(pendingFocus);

        }

        pendingFocus = "";

    }


    function loadBookmarks() {

        // Una única solicitud por carga del launcher.
        // No utilizar intervalos ni peticiones periódicas.

        fetch(BOOKMARKS_URL, {

            cache: "no-cache",

            credentials: "same-origin"

        })

        .then(function (response) {

            if (!response.ok) {

                throw new Error(
                    "HTTP " + response.status
                );

            }

            return response.json();

        })

        .then(function (items) {

            if (!Array.isArray(items)) {

                throw new Error(
                    "Formato de favoritos incorrecto"
                );

            }

            renderBookmarks(items);

            restoreBookmarkFocus();

        })

        .catch(function () {

            bookmarksContainer.textContent = "";

            bookmarksContainer.appendChild(

                createEmptyMessage(
                    "No se pudieron cargar los favoritos."
                )

            );

            pendingFocus = "";

        });

    }


    // =========================
    // HISTORIAL
    // =========================

    function renderHistory() {

        var history = Storage.getHistory();

        historyContainer.textContent = "";

        clearButton.disabled = history.length === 0;

        if (history.length === 0) {

            historyContainer.appendChild(

                createEmptyMessage(
                    "No hay páginas recientes."
                )

            );

            return;
        }

        var fragment = document.createDocumentFragment();

        for (var i = 0; i < history.length; i++) {

            var item = history[i];

            var button = document.createElement(
                "button"
            );

            button.type = "button";

            button.className =
                "focusable history-button";

            button.setAttribute(
                "data-focus-id",
                "history:" + item.url
            );

            button.setAttribute(
                "data-url",
                item.url
            );

            button.textContent = item.url;

            fragment.appendChild(button);

        }

        historyContainer.appendChild(fragment);

    }


    function resetClearConfirmation() {

        confirmingClear = false;

        clearButton.textContent = "Limpiar historial";

    }


    function clearHistory() {

        // Solicitar una segunda pulsación de Enter
        // para evitar eliminar datos por accidente.

        if (!confirmingClear) {

            confirmingClear = true;

            clearButton.textContent = "Confirmar borrado";

            setStatus(
                "Presiona Enter nuevamente para borrar el historial."
            );

            return;
        }

        resetClearConfirmation();

        if (!Storage.clearHistory()) {

            setStatus(
                "No fue posible borrar el historial.",
                true
            );

            return;
        }

        renderHistory();

        Navigation.focusById("address");

        setStatus("Historial eliminado.");

    }


    // =========================
    // EVENTOS
    // =========================

    function handleSiteClick(event) {

        // Delegación de eventos:
        // un listener por contenedor.

        var target = event.target;

        var button = target.closest(
            "button[data-url]"
        );

        if (!button ||
            !event.currentTarget.contains(button)) {

            return;
        }

        button.focus();

        openUrl(

            button.getAttribute("data-url")

        );

    }


    function handleSubmit(event) {

        event.preventDefault();

        // Si se envía el formulario desde el teclado
        // virtual, terminar primero la edición.

        if (editing) {

            finishEditing(true);

            return;
        }

        openUrl(address.value);

    }


    function handleAddressKeyDown(event) {

        if (!editing) {
            return;
        }

        if (event.keyCode === 13 &&
            !event.isComposing &&
            !event.repeat) {

            event.preventDefault();

            event.stopPropagation();

            finishEditing(true);

        }

    }


    function handleFocusIn(event) {

        if (event.target !== clearButton &&
            confirmingClear) {

            resetClearConfirmation();

        }

        // Cancelar la restauración pendiente
        // cuando el usuario selecciona otro control.

        if (event.target !== address) {

            pendingFocus = "";

        }

    }


    function handleReturn(event) {

        if (confirmingClear) {

            event.preventDefault();

            resetClearConfirmation();

            setStatus("Borrado cancelado.");

        }

        // En otros casos, dejar que TizenBrew
        // procese Return dentro del launcher.

    }


    function handlePageShow(event) {

        navigating = false;

        if (event.persisted) {

            renderHistory();

            Navigation.focusById(

                Storage.getFocus()

            );

        }

    }


    // =========================
    // INICIALIZACIÓN
    // =========================

    function init() {

        Navigation.init({

            isEditing: function () {

                return editing;

            },

            onStartEditing: startEditing,

            onFinishEditing: function () {

                finishEditing(true);

            },

            onReturn: handleReturn

        });

        form.addEventListener(

            "submit",

            handleSubmit

        );

        address.addEventListener(

            "click",

            startEditing

        );

        address.addEventListener(

            "keydown",

            handleAddressKeyDown

        );

        address.addEventListener(

            "blur",

            function () {

                if (editing) {

                    finishEditing(false);

                }

            }

        );

        bookmarksContainer.addEventListener(

            "click",

            handleSiteClick

        );

        historyContainer.addEventListener(

            "click",

            handleSiteClick

        );

        clearButton.addEventListener(

            "click",

            clearHistory

        );

        document.addEventListener(

            "focusin",

            handleFocusIn

        );

        window.addEventListener(

            "pageshow",

            handlePageShow

        );

        renderHistory();

        // Los favoritos se cargan de forma asíncrona.
        // Su foco se restaura después de leer el JSON.

        Navigation.focusById(pendingFocus);

        loadBookmarks();

        if (Storage.isAvailable()) {

            setStatus("Navegador listo.");

        } else {

            setStatus(

                "Almacenamiento local no disponible.",

                true

            );

        }

    }

    init();

}());
