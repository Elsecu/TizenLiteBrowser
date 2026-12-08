# TizenLite Browser

Launcher web ligero para televisores Samsung
mediante TizenBrew.

## Version

0.1.0 - Prototipo de navegacion.

## Entorno objetivo

- Samsung QN32Q60AAFXZA
- Tizen 6.0
- TizenBrew 2.0.5
- Chromium M76

## Caracteristicas

- JavaScript vanilla.
- Sin dependencias externas.
- Navegacion mediante control remoto.
- Apertura de una URL externa.
- Diagnostico de compatibilidad HTML5 Video.

## Pruebas locales

Ejecutar desde la raiz del repositorio:

    python3 -m http.server 8000 --bind 127.0.0.1

Abrir:

    http://127.0.0.1:8000/app/index.html

## Estado

Prototipo experimental.

La navegacion externa, Return y la reproduccion
HLS requieren validacion en un televisor real.
