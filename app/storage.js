(function () {

    "use strict";

    var HISTORY_KEY = "tizenlite.history.v1";
    var FOCUS_KEY = "tizenlite.focus.v1";

    var MAX_HISTORY = 20;
    var MAX_URL_LENGTH = 2048;


    // Valida y normaliza una dirección web.
    // Devuelve null cuando la dirección no es válida.

    function normalizeUrl(value) {

        if (typeof value !== "string") {
            return null;
        }

        var text = value.trim();

        if (!text || text.length > MAX_URL_LENGTH) {
            return null;
        }

        // Rechazar espacios internos, caracteres de
        // control y barras invertidas.

        if (/[\s\x00-\x1F\x7F\\]/.test(text)) {
            return null;
        }

        // Si no existe protocolo, utilizar HTTPS.

        if (!/^https?:\/\//i.test(text)) {

            // No permitir otros esquemas ni URLs
            // relativas al protocolo.

            if (/^[a-z][a-z0-9+.-]*:/i.test(text) ||
                text.indexOf("//") === 0) {

                return null;
            }

            text = "https://" + text;
        }

        try {

            var url = new URL(text);

            if (url.protocol !== "https:" &&
                url.protocol !== "http:") {

                return null;
            }

            // No permitir credenciales dentro de URLs.

            if (url.username || url.password) {
                return null;
            }

            if (!url.hostname) {
                return null;
            }

            if (url.href.length > MAX_URL_LENGTH) {
                return null;
            }

            return url.href;

        } catch (error) {

            return null;
        }

    }


    // Lectura segura de localStorage.

    function readStorage(key) {

        try {

            return window.localStorage.getItem(key);

        } catch (error) {

            return null;
        }

    }


    // Escritura segura de localStorage.

    function writeStorage(key, value) {

        try {

            window.localStorage.setItem(key, value);

            return true;

        } catch (error) {

            return false;
        }

    }


    // Comprobar si localStorage permite escribir.

    function isAvailable() {

        var key = "tizenlite.storage.test";

        try {

            window.localStorage.setItem(key, "1");

            window.localStorage.removeItem(key);

            return true;

        } catch (error) {

            return false;
        }

    }


    // Obtener y validar los registros guardados.

    function getHistory() {

        var raw = readStorage(HISTORY_KEY);

        if (!raw) {
            return [];
        }

        try {

            var items = JSON.parse(raw);

            if (!Array.isArray(items)) {
                return [];
            }

            var result = [];

            for (var i = 0;
                 i < items.length &&
                 result.length < MAX_HISTORY;
                 i++) {

                var item = items[i];

                if (!item || typeof item !== "object") {
                    continue;
                }

                var url = normalizeUrl(item.url);

                if (!url) {
                    continue;
                }

                var duplicate = result.some(
                    function (entry) {
                        return entry.url === url;
                    }
                );

                if (duplicate) {
                    continue;
                }

                result.push({
                    url: url,
                    visitedAt: Number(item.visitedAt) || 0
                });

            }

            return result;

        } catch (error) {

            return [];
        }

    }


    // Agregar una página al historial.
    // Las visitas repetidas se mueven al principio.

    function addHistory(value) {

        var url = normalizeUrl(value);

        if (!url) {
            return false;
        }

        var history = getHistory();

        history = history.filter(function (item) {

            return item.url !== url;

        });

        history.unshift({

            url: url,

            visitedAt: Date.now()

        });

        history = history.slice(0, MAX_HISTORY);

        return writeStorage(
            HISTORY_KEY,
            JSON.stringify(history)
        );

    }


    // Limpiar exclusivamente nuestro historial.
    // No borrar otros datos del mismo origen.

    function clearHistory() {

        return writeStorage(HISTORY_KEY, "[]");

    }


    // Guardar el último elemento seleccionado.

    function saveFocus(id) {

        if (typeof id !== "string") {
            return false;
        }

        return writeStorage(FOCUS_KEY, id);

    }


    // Recuperar el último elemento seleccionado.

    function getFocus() {

        return readStorage(FOCUS_KEY) || "address";

    }


    // Exponer únicamente las funciones necesarias
    // para el launcher.

    window.TizenLiteStorage = {

        normalizeUrl: normalizeUrl,

        isAvailable: isAvailable,

        getHistory: getHistory,

        addHistory: addHistory,

        clearHistory: clearHistory,

        saveFocus: saveFocus,

        getFocus: getFocus

    };

}());