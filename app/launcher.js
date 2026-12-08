(function () {

    "use strict";

    // Única URL externa permitida en esta etapa.
    var TEST_URL = "https://example.com/";

    var KEY = {
        LEFT: 37,
        UP: 38,
        RIGHT: 39,
        DOWN: 40,
        ENTER: 13,
        RETURN: 10009,
        ESCAPE: 27
    };

    var buttons = [
        document.getElementById("open-site"),
        document.getElementById("check-video")
    ];

    var status = document.getElementById("status");

    var focusIndex = 0;
    var navigating = false;

    // Actualiza el diagnóstico sin interpretar HTML.
    function setStatus(message) {
        status.textContent = message;
    }

    // Cambia el foco al botón indicado.
    function setFocus(index) {

        if (index < 0) {
            index = 0;
        }

        if (index >= buttons.length) {
            index = buttons.length - 1;
        }

        focusIndex = index;
        buttons[focusIndex].focus();
    }

    // Abre una página externa en el documento principal.
    function openSite() {

        // Evita navegaciones duplicadas.
        if (navigating) {
            return;
        }

        navigating = true;

        setStatus("Abriendo:\n" + TEST_URL);

        try {

            window.location.assign(TEST_URL);

        } catch (error) {

            navigating = false;

            setStatus(
                "Error de navegación:\n" +
                error.message
            );
        }
    }

    // Comprueba las capacidades declaradas por HTML5.
    // No descarga ni reproduce ningún video.
    function checkVideo() {

        var video = document.createElement("video");

        var hls = video.canPlayType(
            "application/vnd.apple.mpegurl"
        );

        var hlsAlt = video.canPlayType(
            "application/x-mpegURL"
        );

        var mp4 = video.canPlayType(
            'video/mp4; codecs="avc1.42E01E, mp4a.40.2"'
        );

        var avplay = false;

        // Comprobación defensiva de la API de Samsung.
        try {

            avplay = Boolean(
                window.webapis &&
                window.webapis.avplay
            );

        } catch (error) {

            avplay = false;
        }

        setStatus(
            "HTML5 Video: disponible\n" +
            "HLS: " + (hls || "no declarado") + "\n" +
            "HLS alternativo: " +
                (hlsAlt || "no declarado") + "\n" +
            "MP4 H.264/AAC: " +
                (mp4 || "no declarado") + "\n" +
            "AVPlay visible: " +
                (avplay ? "si" : "no")
        );

        // El elemento nunca se agrega al DOM.
        video = null;
    }

    // Procesa las teclas del control remoto.
    function handleKeyDown(event) {

        var code = event.keyCode;

        switch (code) {

            case KEY.UP:
            case KEY.LEFT:

                event.preventDefault();
                setFocus(focusIndex - 1);
                break;

            case KEY.DOWN:
            case KEY.RIGHT:

                event.preventDefault();
                setFocus(focusIndex + 1);
                break;

            case KEY.ENTER:

                event.preventDefault();

                if (!event.repeat) {
                    buttons[focusIndex].click();
                }

                break;

            case KEY.RETURN:
            case KEY.ESCAPE:

                // No cancelar el comportamiento nativo
                // de Return durante este prototipo.
                setStatus(
                    "Return detectado: " + code
                );

                break;
        }
    }

    // Recupera el estado cuando el navegador vuelve
    // al launcher, incluso desde su caché de navegación.
    function handlePageShow(event) {

        navigating = false;

        setFocus(0);

        setStatus(
            "Launcher activo\n" +
            "Restaurado desde cache: " +
                (event.persisted ? "si" : "no") +
            "\nURL: " + window.location.href
        );
    }

    // Mantiene sincronizado el foco si se utiliza
    // Tab o el ratón durante pruebas en escritorio.
    function handleFocus(event) {

        var index = buttons.indexOf(event.target);

        if (index !== -1) {
            focusIndex = index;
        }
    }

    // Registrar eventos una sola vez.
    buttons[0].addEventListener("click", openSite);
    buttons[1].addEventListener("click", checkVideo);

    document.addEventListener(
        "keydown",
        handleKeyDown
    );

    document.addEventListener(
        "focusin",
        handleFocus
    );

    window.addEventListener(
        "pageshow",
        handlePageShow
    );

    // Inicialización.
    setFocus(0);

    setStatus(
        "Launcher inicializado\n" +
        "Dependencias externas: 0"
    );

}());