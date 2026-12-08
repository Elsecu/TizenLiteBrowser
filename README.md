# TizenLite Browser

Navegador ligero experimental para televisores
Samsung mediante TizenBrew.

## Version

0.2.0 - Launcher, favoritos e historial.

## Entorno objetivo

- Samsung QN32Q60AAFXZA
- Tizen 6.0
- Chromium M76 aproximado
- TizenBrew 2.0.5

## Caracteristicas

- JavaScript vanilla.
- Cero dependencias runtime.
- Navegacion top-level.
- Barra de direcciones HTTP y HTTPS.
- Favoritos configurables mediante bookmarks.json.
- Historial local de hasta 20 registros.
- Navegacion D-pad en el launcher.
- Recuperacion del foco.
- Return mediante script inyectado.
- Teclado virtual nativo pendiente de validacion.

## Arquitectura

Modulo TizenBrew de tipo mods.

El launcher se aloja en GitHub Pages.

El manifiesto y el script inyectado se distribuyen
mediante GitHub y jsDelivr.

## Instalacion

Agregar un modulo GitHub en TizenBrew:

    Elsecu/TizenLiteBrowser@v0.2.0

## Desarrollo local

Ejecutar desde la raiz del repositorio:

    python3 -m http.server 8000 --bind 127.0.0.1

Abrir:

    http://127.0.0.1:8000/app/index.html

## Favoritos

Editar bookmarks.json y publicar los cambios
en la rama utilizada por GitHub Pages.

## Limitaciones

La reinyeccion fue validada en example.com
y example.org.

El comportamiento en otros dominios depende
del motor web y de las politicas del sitio.

La reproduccion HLS, el bloqueo de publicidad,
el teclado nativo y las pruebas prolongadas
requieren validacion adicional.

El historial registra las direcciones abiertas
desde el launcher, no toda la navegacion externa.
