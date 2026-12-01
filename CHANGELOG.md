# Changelog

Todas las novedades relevantes de este repositorio se registran aquí.

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el
versionado es [SemVer](https://semver.org/lang/es/).

La **versión vive en `package.json`**: el tag de la release y el `CHANGELOG.md`
deben coincidir con ella. El versionado es automático: `release-please` mantiene
un PR de release contra `develop` que sube la versión y escribe esta sección; al
mergearlo se crean el tag anotado y la GitHub Release. Ver
[`conventions/versioning.md`](https://github.com/DolyLanguagesORG/dolynation-ehecatl-docs/blob/develop/conventions/versioning.md).

## [2.3.1](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v2.3.0...v2.3.1) (2026-12-01)


### Bug Fixes

* **profile:** hide password recovery card and mfa password field for oauth-only accounts ([#250](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/250)) ([7e05569](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/7e05569d8fc02140db173377949ebe0d3a6187d5))

## [2.3.0](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v2.2.0...v2.3.0) (2026-11-30)


### Features

* **auth:** agregar interfaz multi-canal de recuperacion de contrasena ([#247](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/247)) ([07c90d6](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/07c90d6e94450137352f68552480b66204178ca5))

## [2.2.0](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v2.1.0...v2.2.0) (2026-11-30)


### Features

* **security:** add BFF CSRF Origin/Referer validation and XSS/CSRF tests ([#242](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/242)) ([ad652eb](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/ad652eb8e6d987039df05cac44b02bdeca8ea549))

## [2.1.0](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v2.0.0...v2.1.0) (2026-11-30)


### Features

* **auth:** add MFA TOTP UI, 2FA login challenge, and active sessions panel ([#240](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/240)) ([078aac2](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/078aac2215d358b7d60b3e3c3e57e318eb39539f))

## [2.0.0](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v1.7.0...v2.0.0) (2026-11-30)


### Features

* **release:** preparar version 2.0.0 ([6a87e54](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/6a87e5491644c697dbcb47ff531ac42b794f7604))

## [1.7.0](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v1.6.0...v1.7.0) (2026-11-30)


### Features

* **pwa:** add sidebar install app button and install guide dialog ([#229](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/229)) ([9896834](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/9896834ab7e4af3634f66cd1bc12ce70cae779b3))

## [1.6.0](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v1.5.0...v1.6.0) (2026-11-30)


### Features

* **tour:** cada pantalla ensena su recorrido la primera vez ([#228](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/228)) ([c4de0d9](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/c4de0d922f96178e05acd77a3a63f46a74f9c351))
* **tour:** el boton de ayuda flotante en todas las pantallas ([#226](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/226)) ([215c88d](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/215c88d42099ac9fd99fe4f2d94ee1299942088f))

## [1.5.0](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v1.4.0...v1.5.0) (2026-11-30)


### Features

* **tour:** el contenido exacto y el recorrido de mis lecturas ([#224](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/224)) ([44d1a2b](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/44d1a2b1ab641ebea78db767883bc330f62da55e))

## [1.4.0](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v1.3.0...v1.4.0) (2026-11-30)


### Features

* **tour:** el boton de ayuda, el hub y el recorrido de bienvenida ([#223](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/223)) ([59ad1c1](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/59ad1c1dee17381cdc159069e090773078eae989))
* **tour:** los cuatro recorridos y sus textos ([#221](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/221)) ([d8350b7](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/d8350b728ef1c04f4dfc2942e0b66ce5afaf57c8))

## [1.3.0](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v1.2.0...v1.3.0) (2026-11-30)


### Features

* **tour:** el motor de los recorridos guiados ([#219](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/219)) ([ba593aa](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/ba593aaae29dd7d320986d93e8cb4345294b9e1a))

## [1.2.0](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v1.1.1...v1.2.0) (2026-11-29)


### Features

* **pwa:** complete offline results, glossary sync, and AI lookup queue ([#217](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/217)) ([4b27212](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/4b27212d974217aef46ab961bb84e21036c8007c))

## [1.1.1](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v1.1.0...v1.1.1) (2026-11-29)


### Bug Fixes

* **pwa:** persist offline session snapshot and resolve latest dev app version ([#215](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/215)) ([cd869d8](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/cd869d860e55fb3e61c1c95488bdcf59e9fba460))

## [1.1.0](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v1.0.0...v1.1.0) (2026-11-29)


### Features

* **pwa:** integrar PWA instalable y modo offline en develop ([#212](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/212)) ([ec45a02](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/ec45a0212df309184ebe5bfc94def01427bdab9a))


### Bug Fixes

* **pwa:** cachear chunks de pagina, manifest y fallback offline en develop ([#214](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/214)) ([f2f7782](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/f2f7782bf078d17d14ce939de5f861e467da5eff))

## [1.0.0](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v0.18.0...v1.0.0) (2026-11-28)


### Features

* **release:** preparar version 1.0.0 ([b6fe600](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/b6fe600deb9fb7c93a9798227b987e66e1719841))

## [0.18.0](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v0.17.2...v0.18.0) (2026-11-28)


### Features

* **auth:** blindar historial de sesion oauth y cancelar ia con abort controller ([#208](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/208)) ([6fabb84](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/6fabb84eff0579f20b78b16045448aee3d8779c3))
* **ui:** agregar guardas de navegacion, sincronizar racha y unificar validaciones ([#205](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/205)) ([43e8eeb](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/43e8eeb319298292965e1c4580ead226f4e07b03))

## [0.17.2](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v0.17.1...v0.17.2) (2026-11-26)


### Bug Fixes

* **auth:** omite /auth/me en focus cuando Stripe esta activo ([#203](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/203)) ([26921c8](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/26921c8b31b3764cc7544a52b45b54568246a6db)), closes [#189](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/189)
* **ui:** alinea modulo de amistades con contrato real del backend ([#197](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/197)) ([5ec278b](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/5ec278b9267a671184220730adc745da5b3624ae)), closes [#196](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/196)

## [0.17.1](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v0.17.0...v0.17.1) (2026-11-24)


### Bug Fixes

* **i18n:** mapear errores de politica estricta OAuth ([#194](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/194)) ([146482e](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/146482ed477d271cd05d5c3f4d13c6ae61489ed4))

## [0.17.0](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v0.16.3...v0.17.0) (2026-11-24)


### Features

* **ui:** implementa modulo de amistades, invitaciones y rachas diarias ([#184](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/184)) ([22b5d4c](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/22b5d4c762e55895b28cea2314fd3915ea32b46f))

## [0.16.3](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v0.16.2...v0.16.3) (2026-11-24)


### Bug Fixes

* **ui:** ofrece reintentar cuando la generación se cancela por timeout ([#181](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/181)) ([46ee08b](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/46ee08ba933d2f8f1bd39c565324b2ee328bdf2e)), closes [#180](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/180)

## [0.16.2](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v0.16.1...v0.16.2) (2026-11-24)


### Bug Fixes

* **billing:** envia token turnstile en checkout stripe y evita sondeo de /auth/me ([#187](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/187)) ([dda2bf6](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/dda2bf63701994d7813c04ae2d1b8d58170d1b2a))

## [0.16.1](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v0.16.0...v0.16.1) (2026-11-24)


### Bug Fixes

* **ci:** construye imagenes amd64 y arm64 en runners nativos sin QEMU ([#182](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/182)) ([b6ed9d6](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/b6ed9d6df18cd64c5b3a65b30fa788609fcec649))

## [0.16.0](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v0.15.0...v0.16.0) (2026-11-24)


### Features

* **ui:** configura favicons de Doly, SEO, Open Graph y manifiesto ([#175](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/175)) ([0d01005](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/0d01005db0078c43a6a3d69fee31200cd76eb95e))


### Bug Fixes

* **ui:** calcula los dias de la racha con la hora de Mexico ([#178](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/178)) ([b6d55d3](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/b6d55d3f50b80d99cc145b365a2001d3e23461c4)), closes [#176](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/176)

## [0.15.0](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v0.14.1...v0.15.0) (2026-11-23)


### Features

* **ui:** integra boton y bff de inicio de sesion con microsoft oauth ([#170](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/170)) ([f7ce91a](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/f7ce91a7e0e4d04655bd5db8da769c1ca00b6c9a))

## [0.14.1](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v0.14.0...v0.14.1) (2026-11-23)


### Bug Fixes

* **kanban:** el tablero se lee entero (pagina los items) ([#163](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/163)) ([01289d4](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/01289d4e013821b11dcb1e3e1ada079de6343d55))

## [0.14.0](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v0.13.0...v0.14.0) (2026-11-23)


### Features

* **security:** integra cloudflare turnstile invisible en formularios criticos y proxy bff ([#140](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/140)) ([294c562](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/294c562f782bda0cc7b60dbb4575ab773b601522))

## [0.13.0](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v0.12.0...v0.13.0) (2026-11-23)


### Features

* **ui:** integra gestion de suscripcion stripe, tarjeta y facturas ([#152](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/152)) ([0813b6c](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/0813b6cd05e88ae746b915fef3b14632db65e763))

## [0.12.0](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v0.11.0...v0.12.0) (2026-11-23)


### Features

* **ui:** agrega bloqueo anual y compra de credito de idioma con stripe ([#151](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/151)) ([5b79448](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/5b7944819dfbf602be56fd23df31b1e2136c2816))

## [0.11.0](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v0.10.0...v0.11.0) (2026-11-23)


### Features

* **ui:** agrega base de billing, sdk stripe, bff y route guards ([#149](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/149)) ([d07fbdb](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/d07fbdb599c5fc6876ef1306f454b0d2de1235ee))

## [0.10.0](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v0.9.0...v0.10.0) (2026-11-21)


### Features

* **ui:** integra inicio de sesion y registro con google oauth ([#129](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/129)) ([1b2bdf7](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/1b2bdf723261d1de645d480875676743441e701e))

## [0.9.0](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v0.8.1...v0.9.0) (2026-11-21)


### Features

* **readings:** usa el endpoint dedicado para la explicacion detallada ([#126](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/126)) ([1b44a1b](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/1b44a1b4edf2056f06632487ee701576fd47dc5c))


### Bug Fixes

* **ui:** distingue timeout de IA de una falla de red ([#124](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/124)) ([611c5f2](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/611c5f228322782fdf63e4de963ded967598aeee))

## [0.8.1](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v0.8.0...v0.8.1) (2026-11-20)


### Bug Fixes

* **ui:** mejora hidratacion SSR, drawer de glosario y calendario ([#120](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/120)) ([d830c3b](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/d830c3bc17ce9e48a68793748564a187efc0cc8f))

## [0.8.0](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v0.7.4...v0.8.0) (2026-11-19)


### Features

* **ui:** agrega panel admin, solicitudes de acceso y sanitiza errores ([#118](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/118)) ([9dda691](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/9dda691f7067e7f0dd6ecc91f53cbe09ba86c5e7))

## [0.7.4](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v0.7.3...v0.7.4) (2026-11-18)


### Bug Fixes

* **ui:** el badge muestra la version que inyecta el deploy ([#116](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/116)) ([d9236af](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/d9236afc946ffcae345f1f2a9585dee9179de32a)), closes [#107](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/107)

## [0.7.3](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v0.7.2...v0.7.3) (2026-11-18)


### Bug Fixes

* **ui:** la version del deploy de desarrollo se resuelve sin depender de git ni de permisos ([#112](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/112)) ([27d0f16](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/27d0f1659531be2aaa71e5e7ba78ecf4a98c3b44)), closes [#107](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/107)

## [0.7.2](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v0.7.1...v0.7.2) (2026-11-18)


### Bug Fixes

* **ui:** la version del deploy de desarrollo se lee sin depender de git ni de raw ([#110](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/110)) ([6c74348](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/6c743483b0ffa69e3b47aeaf0d59462c3ecf52cc)), closes [#107](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/107)
* **ui:** la version real llega al contenedor y al entorno de desarrollo ([#108](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/108)) ([51eb8ea](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/51eb8eabe9ae34adc7f9fdf3cf5a2c36ae753a0f)), closes [#119](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/119)

## [0.7.1](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v0.7.0...v0.7.1) (2026-11-16)


### Bug Fixes

* **ui:** el badge de version usa la ruta /version y no da 404 ([#103](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/103)) ([4ec5ae9](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/4ec5ae9cb1565b4a015392a37f365c71bf44cced)), closes [#138](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/138)

## [0.7.0](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v0.6.1...v0.7.0) (2026-11-16)


### Features

* **i18n:** trae el trabajo de multilingual y glosario de la rama de Sebastian ([#98](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/98)) ([5fb8f03](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/5fb8f0350fbce07f48ac19738d6de9d7c454f39b))

## [0.6.1](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v0.6.0...v0.6.1) (2026-11-15)


### Bug Fixes

* **front:** arregla el websocket de HMR y migra middleware a proxy ([#91](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/91)) ([7eb34bf](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/7eb34bfcace41539040fbdb6536523eec81ee997)), closes [#90](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/90)
* **kanban:** leer la accion del evento y no el nombre del step ([#88](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/88)) ([6ba775c](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/6ba775cd66e37bf9ada8f2688959d90660dd38c4)), closes [#66](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/66)

## [0.6.0](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v0.5.0...v0.6.0) (2026-11-15)


### Features

* **front:** conecta el flujo completo y ejecuta las pruebas en cada PR ([#85](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/85)) ([794d2fa](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/794d2fa395fbbca399119d3781bbe16ad56d1f2c))


### Bug Fixes

* **kanban:** detecta si un numero es issue o pull request ([#86](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/86)) ([01bfde0](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/01bfde01158ee33e6b42be31853c4a0a8bb557b3)), closes [#66](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/66)

## [0.5.0](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v0.4.0...v0.5.0) (2026-11-13)


### Features

* **readings:** formulario de seleccion de parametros de estudio ([#83](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/83)) ([fb0f6ca](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/fb0f6cab2ecc713e5ed692ef6d3b6cc9a3914987))

## [0.4.0](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v0.3.3...v0.4.0) (2026-11-12)


### Features

* **auth:** maquetar e integrar vistas de login y registro ([#70](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/70)) ([2e43c2f](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/2e43c2fa61060a589aa9e74179bc771c3771c79e))
* **kanban:** las issues pasan a 'In Review' solas ([#75](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/75)) ([cf49b60](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/cf49b605e3a33d99e31cf6e60cfe361274615073)), closes [#66](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/66)
* **kanban:** las issues pasan a 'In Review' solas ([#76](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/76)) ([9cd786f](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/9cd786fbf9a20c8ceab77dc2bcd5b50973556233)), closes [#66](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/66)
* **kanban:** las issues pasan a 'In Review' solas ([#77](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/77)) ([ba80d67](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/ba80d674d3148bf90a2846a894c2fe3fff68e901)), closes [#66](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/66)
* **kanban:** las issues pasan a 'In Review' solas ([#78](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/78)) ([5488a84](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/5488a8413f2138f6bc117f90a5b777a6e1643ce2)), closes [#66](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/66)
* **kanban:** las issues pasan a 'In Review' solas ([#79](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/79)) ([433bb92](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/433bb922d77f38b29fcdbf723ac1c340ed7eca7d)), closes [#66](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/66)
* **kanban:** las issues pasan a 'In Review' solas ([#80](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/80)) ([2967e99](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/2967e99ed91e3dd504de853ccd992229135fcb84)), closes [#66](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/66)


### Bug Fixes

* **ci:** el .env del servidor se escribe con umask 077 y la llave del host se fija ([#73](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/73)) ([346f215](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/346f2153c8bfd8c4472cea9d21b506cf503a723b)), closes [#6](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/6)
* **ci:** validar la rama normalizada (los acentos no bloquean el PR) ([#71](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/71)) ([17d139e](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/17d139e777878193b3078187a6d2ed319c83aa36)), closes [#46](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/46)
* **ci:** validar los workflows con actionlint ([#81](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/81)) ([1bb4b4d](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/1bb4b4d36c53aff98863184dafddf5b8f84ac9d1)), closes [#46](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/46)

## [0.3.3](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v0.3.2...v0.3.3) (2026-11-09)


### Bug Fixes

* **ci:** la APP_VERSION de la imagen sale del manifiesto cuando no hay tag ([#61](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/61)) ([1705e2c](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/1705e2cedb81dea47f766fdbc3e7c8888da083ca)), closes [#43](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/43)

## [0.3.2](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v0.3.1...v0.3.2) (2026-11-09)


### Bug Fixes

* **ci:** autenticar en GHCR con el PAT ([#59](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/59)) ([b848b5b](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/b848b5b5ea6cbdaded1abde125179c8b4918091b)), closes [#43](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/43)
* **ci:** construir la imagen multi-arquitectura (amd64 y arm64) ([#60](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/60)) ([6e5c4aa](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/6e5c4aad06b8f6dfe8515f063870991d36d3aa75)), closes [#43](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/43)
* **ci:** escribir las etiquetas multi-linea con el delimitador de GITHUB_OUTPUT ([#57](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/57)) ([ad75f51](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/ad75f51bb609697553a00808d8a5dec1f0a0425b)), closes [#43](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/43)

## [0.3.1](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v0.3.0...v0.3.1) (2026-11-09)


### Bug Fixes

* **ci:** construir la imagen con expresiones validas y etiquetas inmutables ([#56](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/56)) ([bb637ae](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/bb637aea960d8abc5392accaae1885baf521b448)), closes [#43](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/43)
* **release:** activar el auto-merge aunque el PR de release ya exista ([#52](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/52)) ([ea6a8c8](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/ea6a8c8f3783eb9fdfe7f247ead14b1634aa4106)), closes [#4](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/4)

## [0.3.0](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v0.2.1...v0.3.0) (2026-11-08)


### Features

* **docker:** imagen del frontend para staging y produccion ([#53](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/53)) ([8db9155](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/8db9155e2a840073336e2f5c6e55f56f46da503e)), closes [#27](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/27)


### Bug Fixes

* **ci:** enviar el nombre del repositorio en el aviso al manifiesto ([#49](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/49)) ([a64b21a](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/a64b21a3c7d14e1810a856ee0159ac8b50b9bde5))

## [0.2.1](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v0.2.0...v0.2.1) (2026-11-06)


### Bug Fixes

* **ci:** separar el checkout del paso que anota el tag ([#47](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/47)) ([a93a280](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/a93a280d63c740f920f50d0c74e424861a5e1ba5))

## [0.2.0](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v0.1.1...v0.2.0) (2026-11-06)


### Features

* **api:** proxear la API del backend desde Next.js ([#36](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/36)) ([9b2b15f](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/9b2b15f4fefabbd1012302b9140a131e3cfa4cca))
* **ui:** configura layout base, tema blanco y negro y cliente http ([#31](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/31)) ([e07d88f](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/e07d88fd1d2a458b3eb3434d4b86cada4155f242))


### Bug Fixes

* **ci:** compartir el agente SSH entre todos los pasos del workflow ([#38](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/38)) ([9dcc553](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/9dcc5537755345b4c3dd98d9073ebdf31ffc92d7))
* **ci:** desplegar con la llave cifrada y escribir BACKEND_INTERNAL_URL ([#37](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/37)) ([f4a881d](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/f4a881d6635ce32ff87dca8fa581d153458f9496))
* **ci:** eximir a Dependabot de la validacion y evitar majors incompatibles ([#35](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/35)) ([5d6e4af](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/5d6e4af5b9b3f50832d947f223b7964c9e807684))
* **ci:** reportar el estado del deployment a GitHub ([#41](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/issues/41)) ([0d15ffa](https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/commit/0d15ffad17e92713ccf7c8b87faf73641455b923))

## [No publicado]

### Añadido
- Devcontainer para trabajar en Codespaces con Node 22, Docker y `gh`.

### Cambiado
- La versión de `package.json` pasa de `0.1.0` a `0.1.1`, que es la release
  real del repositorio.

## [0.1.1] - 2026-10-12

### Añadido
- Correcciones de CI y de configuración de la plantilla de pull request.

## [0.1.0] - 2026-10-12

### Añadido
- Estructura inicial del repositorio con Next.js 16, TypeScript y Tailwind CSS 4.

[No publicado]: https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/compare/v0.1.1...HEAD
[0.1.1]: https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/releases/tag/v0.1.1
[0.1.0]: https://github.com/DolyLanguagesORG/dolynation-tonatiuh-front/releases/tag/v0.1.0
