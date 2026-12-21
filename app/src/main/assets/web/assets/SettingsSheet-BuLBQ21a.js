import{r as e}from"./rolldown-runtime-BLXQ4ufn.js";import{o as t,s as n}from"./motion-123W3823.js";import{D as r,E as i,G as a,J as o,Pt as s,R as c,V as l,b as u,dt as d,et as f,i as p,n as m,ot as h,s as g}from"./vendor-B6hCzG4-.js";import{g as _,ht as v,l as y,mt as b,o as x,ot as S,st as C}from"./index-CEsbq7N-.js";import{t as w}from"./AnimatedSheet-Ct6__fmR.js";import{PassControls as T}from"./PassStoreSheet-Bg8fRrH2.js";var E=e(n(),1),D=t(),O=`1.0.0`,k=[{id:`audio`,label:`tab.audio`,icon:D.jsx(p,{size:15})},{id:`graphics`,label:`tab.graphics`,icon:D.jsx(c,{size:15})},{id:`controls`,label:`tab.controls`,icon:D.jsx(f,{size:15})},{id:`gameplay`,label:`tab.gameplay`,icon:D.jsx(u,{size:15})},{id:`accessibility`,label:`tab.accessibility`,icon:D.jsx(s,{size:15})},{id:`language`,label:`tab.language`,icon:D.jsx(a,{size:15})},{id:`data`,label:`tab.data`,icon:D.jsx(i,{size:15})},{id:`about`,label:`tab.about`,icon:D.jsx(o,{size:15})}],A=[[`W A S D / Arrows`,`Walk · drive`],[`Shift`,`Sprint`],[`Mouse drag`,`Look`],[`E`,`Grab · use · interact`],[`F`,`Drop held item · lower forks`],[`V`,`Inspect`],[`1 / 2 (M)`,`Hands / magnet`],[`C`,`Camera mode`],[`R / F · T / G`,`Forklift: forks up/down · tilt`],[`Space`,`Forklift brake`],[`H · I · P · Q`,`Forklift: horn · engine · park brake · exit`],[`Esc`,`Pause · back`]],j=[[`Worker models & base animations — Quaternius Ultimate Modular Men/Women`,`CC0 1.0`],[`Generated hair, beards, hats, gear and extra clips (from the CC0 kits)`,`CC0 1.0`],[`Textures, sky, decals, posters — procedural, this game`,`Project licence`],[`Sound effects & music — synthesised at runtime, this game`,`Project licence`],[`three.js, React Three Fiber, React, zustand, framer-motion`,`MIT`],[`lucide-react icons`,`ISC`],[`AndroidX libraries`,`Apache 2.0`],[`Google Play Billing Library`,`Android SDK licence`],[`ieee754 (transitive)`,`BSD-3-Clause`]];function M({label:e,checked:t,onChange:n,testId:r}){return D.jsxs(`label`,{className:`setting-row`,children:[D.jsx(`span`,{children:e}),D.jsx(`input`,{type:`checkbox`,"data-testid":r,checked:t,onChange:e=>n(e.target.checked)})]})}function N({label:e,value:t,min:n,max:r,step:i,format:a,onChange:o,testId:s}){return D.jsxs(`label`,{className:`setting-row setting-slider`,children:[D.jsxs(`span`,{children:[e,` `,D.jsx(`b`,{className:`tabular`,children:a(t)})]}),D.jsx(`input`,{type:`range`,"aria-label":e,"data-testid":s,min:n,max:r,step:i,value:t,onChange:e=>o(Number(e.target.value))})]})}function P({label:e,value:t,options:n,onChange:r,testId:i,note:a}){return D.jsxs(`label`,{className:`setting-row`,children:[D.jsxs(`span`,{children:[e,a&&D.jsxs(`small`,{className:`setting-inline-note`,children:[` · `,a]})]}),D.jsx(`select`,{"aria-label":e,"data-testid":i,value:String(t),onChange:e=>{let t=e.target.value,i=n.find(([e])=>String(e)===t);i&&r(i[0])},children:n.map(([e,t])=>D.jsx(`option`,{value:String(e),children:t},String(e)))})]})}var F=e=>`${Math.round(e*100)}%`,I=e=>`${e.toFixed(1)}x`;function L(){let e=_(e=>e.settingsOpen),t=_(e=>e.settings),n=_(e=>e.updateSettings),i=_(e=>e.shiftGuideDismissed),a=_(e=>e.initialized&&!e.titleScreenOpen),s=_(e=>e.saveSlot),c=v(e=>e.ownsPass),u=v(e=>e.busy),f=v(e=>e.message),p=v(e=>e.messageKey),L=y(),[R,z]=E.useState(`audio`),[B,V]=E.useState(0),[H,U]=E.useState(!1),W=()=>{V(0),_.getState().setSettingsOpen(!1)},G=e=>n(e),K=t,q=e=>{let t=C(_.getState().settings,e);n(t),e===`gameplay`&&a&&_.getState().shiftGuideDismissed&&_.getState().dismissShiftGuide();let r=k.find(t=>t.id===e).label;_.getState().showToast(L(`settings.resetDone`,{section:L(r)}))},J=()=>{switch(R){case`audio`:return D.jsxs(D.Fragment,{children:[D.jsx(M,{label:L(`set.sound`),testId:`set-sound`,checked:K.soundEnabled,onChange:e=>G({soundEnabled:e})}),D.jsx(N,{label:L(`set.master`),testId:`set-master`,value:K.masterVolume??1,min:0,max:1,step:.05,format:F,onChange:e=>G({masterVolume:e})}),D.jsx(N,{label:L(`set.music`),testId:`set-music`,value:K.musicVolume??.45,min:0,max:1,step:.05,format:F,onChange:e=>G({musicVolume:e})}),D.jsx(N,{label:L(`set.sfx`),testId:`set-sfx`,value:K.sfxVolume??.85,min:0,max:1,step:.05,format:F,onChange:e=>G({sfxVolume:e})}),D.jsx(N,{label:L(`set.ambient`),testId:`set-ambient`,value:K.ambientVolume??.6,min:0,max:1,step:.05,format:F,onChange:e=>G({ambientVolume:e})}),D.jsx(M,{label:L(`set.muteBg`),testId:`set-mute-bg`,checked:K.muteInBackground!==!1,onChange:e=>G({muteInBackground:e})})]});case`graphics`:return D.jsxs(D.Fragment,{children:[D.jsx(P,{label:L(`set.quality`),testId:`set-quality`,value:K.gfxTier??`auto`,options:[[`auto`,L(`set.q.auto`)],[`low`,L(`set.q.low`)],[`medium`,L(`set.q.medium`)],[`high`,L(`set.q.high`)]],onChange:e=>G({gfxTier:e})}),D.jsx(N,{label:L(`set.renderScale`),testId:`set-render-scale`,value:K.renderScale??1,min:.5,max:1,step:.05,format:F,onChange:e=>G({renderScale:e})}),D.jsx(M,{label:L(`set.shadows`),testId:`set-shadows`,checked:K.shadowsEnabled!==!1,onChange:e=>G({shadowsEnabled:e})}),D.jsx(P,{label:L(`set.viewDistance`),testId:`set-view-distance`,value:K.viewDistance??`far`,options:[[`near`,L(`set.vd.near`)],[`medium`,L(`set.vd.medium`)],[`far`,L(`set.vd.far`)]],onChange:e=>G({viewDistance:e})}),D.jsx(P,{label:L(`set.fpsCap`),testId:`set-fps-cap`,value:K.fpsCap,options:[[60,L(`set.fps60`)],[30,L(`set.fps30`)]],onChange:e=>G({fpsCap:e})}),D.jsx(M,{label:L(`set.showFps`),testId:`set-show-fps`,checked:!!K.showFps,onChange:e=>G({showFps:e})}),D.jsx(N,{label:L(`set.brightness`),testId:`set-brightness`,value:K.brightness??1,min:.7,max:1.4,step:.05,format:F,onChange:e=>G({brightness:e})}),D.jsx(`p`,{className:`setting-note`,children:L(`set.textureNote`)})]});case`controls`:return D.jsxs(D.Fragment,{children:[D.jsx(N,{label:L(`set.lookX`),testId:`set-look-x`,value:K.lookSensitivity,min:.3,max:2.5,step:.1,format:I,onChange:e=>G({lookSensitivity:e})}),D.jsx(N,{label:L(`set.lookY`),testId:`set-look-y`,value:K.lookSensitivityY??1,min:.3,max:2.5,step:.1,format:I,onChange:e=>G({lookSensitivityY:e})}),D.jsx(M,{label:L(`set.invertY`),testId:`set-invert-y`,checked:!!K.invertY,onChange:e=>G({invertY:e})}),D.jsx(N,{label:L(`set.stickSize`),testId:`set-stick-size`,value:K.joystickSize??1,min:.8,max:1.3,step:.05,format:F,onChange:e=>G({joystickSize:e})}),D.jsx(N,{label:L(`set.stickOpacity`),testId:`set-stick-opacity`,value:K.joystickOpacity??.85,min:.3,max:1,step:.05,format:F,onChange:e=>G({joystickOpacity:e})}),D.jsx(M,{label:L(`set.leftHanded`),testId:`set-left-handed`,checked:!!K.leftHandedHud,onChange:e=>G({leftHandedHud:e})}),D.jsx(M,{label:L(`set.haptics`),testId:`set-haptics`,checked:K.hapticsEnabled,onChange:e=>G({hapticsEnabled:e})}),D.jsx(N,{label:L(`set.hapticStrength`),testId:`set-haptic-strength`,value:K.hapticStrength??1,min:.25,max:1.5,step:.05,format:F,onChange:e=>G({hapticStrength:e})}),D.jsx(`div`,{className:`settings-subhead`,children:L(`set.keys`)}),D.jsx(`table`,{className:`keybind-table`,children:D.jsx(`tbody`,{children:A.map(([e,t])=>D.jsxs(`tr`,{children:[D.jsx(`td`,{children:D.jsx(`kbd`,{children:x(e)})}),D.jsx(`td`,{children:x(t)})]},e))})})]});case`gameplay`:return D.jsxs(D.Fragment,{children:[D.jsx(M,{label:L(`set.hints`),testId:`set-hints`,checked:K.showHints!==!1&&!(a&&i),onChange:e=>{G({showHints:e});let t=_.getState();a&&e&&t.shiftGuideDismissed&&t.dismissShiftGuide()}}),D.jsx(M,{label:L(`set.headBob`),testId:`set-head-bob`,checked:!!K.headBob,onChange:e=>G({headBob:e})}),D.jsx(N,{label:L(`set.fov`),testId:`set-fov`,value:K.fov??64,min:55,max:85,step:1,format:e=>`${Math.round(e)}°`,onChange:e=>G({fov:e})}),D.jsx(P,{label:L(`set.units`),testId:`set-units`,value:K.units??`kg`,options:[[`kg`,`kg`],[`lb`,`lb`]],onChange:e=>G({units:e})}),D.jsx(P,{label:L(`set.autosave`),testId:`set-autosave`,value:K.autosaveIntervalSec??60,options:S.map(e=>[e,e===0?L(`set.autosaveOff`):e<60?L(`set.everySec`,{n:e}):L(`set.everyMin`,{n:e/60})]),onChange:e=>G({autosaveIntervalSec:e})}),c?D.jsx(T,{}):D.jsxs(`button`,{type:`button`,className:`setting-row locked-row`,onClick:()=>_.getState().setPassStoreOpen(!0,a?`pause`:`title`),children:[D.jsxs(`span`,{children:[D.jsx(d,{size:12}),` `,x(`2x shift speed · Auto-sort conveyor`)]}),D.jsxs(`span`,{className:`locked-chip`,children:[D.jsx(l,{size:12}),` `,x(`Yard Owner Pass`)]})]})]});case`accessibility`:return D.jsxs(D.Fragment,{children:[D.jsx(N,{label:L(`set.textSize`),testId:`set-text-size`,value:K.textScale??1,min:.85,max:1.4,step:.05,format:F,onChange:e=>G({textScale:e})}),D.jsx(M,{label:L(`set.colorblind`),testId:`set-colorblind`,checked:K.colorblindCues!==!1,onChange:e=>G({colorblindCues:e})}),D.jsx(M,{label:L(`set.reduceMotion`),testId:`set-reduce-motion`,checked:!!K.reduceMotion,onChange:e=>G({reduceMotion:e})}),D.jsx(M,{label:L(`set.highContrast`),testId:`set-high-contrast`,checked:!!K.highContrastHud,onChange:e=>G({highContrastHud:e})})]});case`language`:return D.jsxs(D.Fragment,{children:[D.jsx(P,{label:L(`set.language`),testId:`set-language`,value:K.language??`en`,options:[[`en`,`English`],[`es`,`Español`]],onChange:e=>G({language:e})}),D.jsx(`p`,{className:`setting-note`,children:L(`set.langNote`)})]});case`data`:return a?D.jsxs(D.Fragment,{children:[D.jsx(`p`,{className:`setting-note`,children:L(`data.note`)}),D.jsxs(`div`,{className:`settings-btn-row`,children:[D.jsxs(`button`,{type:`button`,className:`menu-btn`,"data-testid":`data-export`,onClick:()=>void _.getState().exportSave(),children:[D.jsx(h,{size:16}),D.jsx(`span`,{children:L(`data.export`)})]}),D.jsxs(`button`,{type:`button`,className:`menu-btn`,"data-testid":`data-import`,onClick:()=>void _.getState().importSave(),children:[D.jsx(g,{size:16}),D.jsx(`span`,{children:L(`data.import`)})]})]}),B===0&&D.jsxs(`button`,{type:`button`,className:`menu-btn danger`,"data-testid":`data-reset`,onClick:()=>V(1),children:[D.jsx(r,{size:16}),D.jsx(`span`,{children:L(`data.reset`)})]}),B>0&&D.jsxs(`div`,{className:`confirm-row`,role:`alert`,"data-testid":`data-reset-confirm`,children:[D.jsx(`span`,{children:B===1?L(`data.resetConfirm1`,{slot:s}):L(`data.resetConfirm2`)}),D.jsx(`button`,{type:`button`,className:`menu-btn danger`,"data-testid":B===1?`data-reset-yes`:`data-reset-really`,onClick:()=>{if(B===1){V(2);return}V(0);let e=_.getState();e.setSettingsOpen(!1),e.setPauseMenuOpen(!1),e.resetNewGame()},children:D.jsx(`span`,{children:L(B===1?`data.resetYes`:`data.resetReally`)})}),D.jsx(`button`,{type:`button`,className:`menu-btn`,"data-testid":`data-reset-cancel`,onClick:()=>V(0),children:D.jsx(`span`,{children:L(`data.cancel`)})})]})]}):D.jsx(`p`,{className:`setting-note`,children:L(`data.inGameOnly`)});case`about`:return D.jsxs(D.Fragment,{children:[D.jsxs(`p`,{className:`setting-row`,"data-testid":`about-version`,children:[D.jsx(`span`,{children:`Scrap Yard Simulator`}),D.jsx(`b`,{className:`tabular`,children:L(`about.version`,{v:O})})]}),D.jsx(`div`,{className:`settings-subhead`,children:L(`about.credits`)}),D.jsx(`p`,{className:`setting-note`,children:L(`about.creditsText`)}),D.jsx(`div`,{className:`settings-subhead`,children:L(`about.licenses`)}),D.jsx(`table`,{className:`keybind-table`,children:D.jsx(`tbody`,{children:j.map(([e,t])=>D.jsxs(`tr`,{children:[D.jsx(`td`,{children:x(e)}),D.jsx(`td`,{children:D.jsx(`b`,{children:x(t)})})]},e))})}),D.jsxs(`div`,{className:`settings-btn-row`,children:[D.jsxs(`button`,{type:`button`,className:`menu-btn`,"data-testid":`about-privacy`,onClick:()=>U(e=>!e),children:[D.jsx(o,{size:16}),D.jsx(`span`,{children:L(`about.privacy`)})]}),D.jsxs(`button`,{type:`button`,className:`menu-btn`,"data-testid":`about-restore`,disabled:u,onClick:()=>b(),children:[D.jsx(r,{size:16}),D.jsx(`span`,{children:L(`about.restore`)})]})]}),(p||f)&&D.jsx(`p`,{className:`setting-note`,role:`status`,"data-testid":`about-restore-status`,children:p?L(p):f}),H&&D.jsx(`pre`,{className:`privacy-text`,"data-testid":`privacy-text`,children:(K.language===`es`?`# Política de privacidad — Scrap Yard Simulator

_Última actualización: 17 de diciembre de 2026._ Desarrollador: Phatass. Contacto: phatass731@gmail.com._
_Versión en vivo: https://mindoblivion.github.io/scrapyard-privacy/es/ (inglés: https://mindoblivion.github.io/scrapyard-privacy/)_

Scrap Yard Simulator («el juego») está creado por el desarrollador independiente Phatass
(«nosotros»). Esta política explica qué sucede con tu información cuando juegas en Android.

## La versión corta

- **No operamos cuentas, publicidad, analíticas, informes de fallos ni sistemas de seguimiento.** El juego no tiene un sistema de cuentas ni un servidor propio y no nos envía partidas guardadas ni perfiles de trabajadores. Google Play Billing es un servicio de plataforma independiente que se utiliza para la compra opcional; a continuación se describe el flujo de datos de compra y propiedad.
- **Tus partidas guardadas permanecen en tu dispositivo.** El progreso, los ajustes y el aspecto de
  tu trabajador se guardan localmente en el almacenamiento privado de la aplicación. Nunca los
  recibimos.
- **Las compras las gestiona Google Play.** Si compras el Pase de Propietario del Desguace opcional
  de pago único (ID de producto \`yard_owner_pass\`), el pago lo procesa íntegramente Google Play
  conforme a la [Política de Privacidad de Google](https://policies.google.com/privacy). El juego
  no recibe ni almacena tu nombre, tu correo electrónico ni tus datos de pago. Solo pregunta a
  Google Play si el pase pertenece a tu cuenta de Google para desbloquear su contenido, también
  después de reinstalar el juego o en otro dispositivo con la misma cuenta.

Al comprar o restaurar el pase, la biblioteca Google Play Billing se comunica con Google Play y la aplicación recibe el ID del producto, el estado de compra y el token necesarios para determinar si el pase pertenece al usuario. La aplicación procesa el token en memoria y lo devuelve a Google Play en una solicitud de confirmación de compra. La aplicación no guarda el token ni lo envía a un servidor del desarrollador. Google Play procesa los datos de pago conforme a sus propias condiciones y política de privacidad.

## Información que el juego guarda en tu dispositivo

| Dato | Para qué | Dónde está |
| --- | --- | --- |
| Partidas guardadas (desguace, dinero, progreso, logros) | Para que puedas seguir jugando | Solo en tu dispositivo |
| Ajustes (idioma, volumen, gráficos, controles) | Para recordar tus preferencias | Solo en tu dispositivo |
| Aspecto de tu trabajador | Para que tu personaje se vea como elegiste | Solo en tu dispositivo |
| Indicador guardado de «pase adquirido» | Para que el pase funcione sin conexión | Solo en tu dispositivo |

Puedes exportar un archivo de partida desde el menú de pausa e importar un archivo que elijas.
Los archivos exportados van donde tú decidas; nunca los vemos. La aplicación desactiva la copia de seguridad en la nube de Android y desactiva la transferencia de datos privados entre dispositivos. Por
tanto, las partidas no se incluyen en las copias de seguridad de Android ni en la transferencia
automática al cambiar de dispositivo. Conserva un archivo exportado en una ubicación que controles
si quieres tener una copia aparte.

## Acceso a la red

La jugabilidad y la gestión de partidas están diseñadas para funcionar sin conexión, y la aplicación no sube partidas guardadas a un servidor del desarrollador. La biblioteca Google Play Billing sí utiliza la red para obtener los detalles del producto, consultar la propiedad de la compra y confirmar compras del Pase de Propietario del Desguace opcional. Por eso, el manifiesto Android combinado incluye los permisos INTERNET y ACCESS_NETWORK_STATE a través de esa biblioteca. Las comunicaciones de facturación se realizan con Google Play conforme a la [Política de Privacidad de Google](https://policies.google.com/privacy).

## Permisos

- **Vibración**: para la respuesta háptica opcional (se puede desactivar en Ajustes).
- **Facturación de Google Play, acceso a la red y estado de la red**: añadidos por la biblioteca
  de facturación de Google Play para la compra opcional. El juego no los usa para nada más.

## Menores

El juego no está dirigido a menores de 13 años. El desarrollador no opera cuentas ni recopila partidas guardadas mediante un servidor propio. Si un usuario realiza o restaura la compra opcional, Google Play procesa la información asociada a la compra y a su propiedad mediante su servicio de facturación, sujeto a las condiciones y la política de privacidad de Google.

## Eliminar tus datos

No hay ninguna cuenta ni servidor del desarrollador que almacene partidas. Desinstalar el juego o borrar su almacenamiento en los ajustes de Android elimina los datos de la aplicación de tu dispositivo. La copia de seguridad en la nube de Android
y la transferencia entre dispositivos están desactivadas para los datos privados de la aplicación. Google Play gestiona los registros de compra asociados a tu cuenta de Google conforme a sus propias políticas. Empezar un «Nuevo desguace» borra esa ranura de guardado.

## Compras, reembolsos y asistencia

El Pase de Propietario del Desguace es una única compra opcional de pago único, no una
suscripción. El precio que muestra Google Play en el momento de la compra es el precio que pagas;
Google Play puede mostrarlo en tu moneda local. Los reembolsos se rigen por las políticas de
reembolso de Google Play. Si el pase no se desbloquea después de comprarlo, comprueba primero que
Google Play tenga iniciada la sesión de la cuenta que lo compró y luego escríbenos a
phatass731@gmail.com; por favor, no envíes datos de tarjetas de pago por correo electrónico.

## Cambios

Si esta política cambia, la nueva versión se publicará en esta misma dirección con una nueva
fecha de «última actualización», antes de lanzar cualquier versión del juego que cambie estas
prácticas de datos.

## Contacto

Preguntas sobre esta política: **phatass731@gmail.com**
`:`# Privacy Policy — Scrap Yard Simulator

_Last updated: December 17, 2026. Developer: Phatass. Contact: phatass731@gmail.com._
_Live version: https://mindoblivion.github.io/scrapyard-privacy/ (Spanish: https://mindoblivion.github.io/scrapyard-privacy/es/)_

Scrap Yard Simulator ("the game") is made by independent developer Phatass ("we", "us"). This policy
explains what happens to your information when you play the game on Android.

## The short version

- **We do not operate accounts, advertising, analytics, crash reporting or tracking.** The game has no developer-operated account system or backend and does not upload gameplay saves or worker profiles to us. Google Play Billing is a separate platform service used for the optional purchase; its purchase and ownership data flow is described below.
- **Your saves stay on your device.** Game progress, settings and your worker's look are stored
  locally in the app's private storage. We never receive them.
- **Purchases are handled by Google Play.** If you buy the optional one-time Yard Owner Pass
  (product ID \`yard_owner_pass\`), the payment is processed entirely by Google Play under
  [Google's Privacy Policy](https://policies.google.com/privacy). The game does not receive or
  store your name, email address or payment details. It only asks Google Play whether the pass is
  owned on your Google account so it can unlock the pass content, including after a reinstall or
  on another device signed in to the same account.

When you buy or restore the pass, the Google Play Billing Library communicates with Google Play and the app receives the product ID, purchase state and purchase token needed to determine whether the pass is owned. The app processes the token in memory and sends it back to Google Play in an acknowledgement request. The token is not persisted by the app or sent to a developer-operated server. Google Play processes payment credentials under its own terms and privacy policy.

## Information the game stores on your device

| Data | Why | Where it lives |
| --- | --- | --- |
| Game saves (yard, cash, progress, achievements) | So you can continue playing | On your device only |
| Settings (language, volume, graphics, controls) | To remember your preferences | On your device only |
| Your worker's appearance | So your character looks the way you chose | On your device only |
| A cached "Yard Owner Pass owned" flag | So the pass works offline | On your device only |

You can export a save file yourself from the pause menu, and import a save file you choose.
Exported files go wherever you choose to put them; we never see them. Android cloud backup and device-to-device transfer are disabled for the app's private data. Your saves therefore are not
included in Android backup or automatic device transfer. Keep an exported save file in a location
you control if you want a separate backup.

## Network access

Gameplay and save management are designed to work offline, and the app does not upload gameplay saves to a developer server. The Google Play Billing Library does use network access to retrieve product details, query purchase ownership and acknowledge purchases for the optional Yard Owner Pass. The merged Android manifest therefore includes INTERNET and ACCESS_NETWORK_STATE permissions through that library. Billing communications are handled with Google Play under [Google's Privacy Policy](https://policies.google.com/privacy).

## Permissions

- **Vibrate** — for optional haptic feedback (can be turned off in Settings).
- **Google Play billing, network access and network state** — added by the Google Play Billing
  Library to support the optional purchase. The game does not use them for anything else.

## Children

The game is not directed at children under 13. The developer does not operate accounts or collect gameplay saves through a developer backend. If a user makes or restores the optional purchase, Google Play processes the associated purchase and ownership information through its billing service, subject to Google's terms and privacy policy.

## Deleting your data

There is no developer-operated account or game backend containing player saves. Uninstalling the game, or clearing its storage in Android Settings, deletes app data from your device. Android cloud backup and device-to-device transfer are
disabled for the app's private data. Google Play manages purchase records associated with your Google account under its own policies. Starting a "New Yard" in the game erases that save slot.

## Purchases, refunds and support

The Yard Owner Pass is a single optional one-time purchase, not a subscription. The price shown in
Google Play at the time of purchase is the price you pay; Google Play may show it in your local
currency. Refunds are handled under Google Play's refund policies. If the pass does not unlock
after a purchase, first check that Google Play is signed in to the account that bought it, then
contact us at phatass731@gmail.com — please do not send payment-card details by email.

## Changes

If this policy changes, the new version will be posted at this same address with a new "last
updated" date, before any version of the game that changes these data practices is released.

## Contact

Questions about this policy: **phatass731@gmail.com**
`).replace(/\[([^\]]+)\]\([^)]+\)/g,`$1`).replace(/\*\*/g,``)}),D.jsx(`p`,{className:`setting-note`,children:L(`about.contact`)})]})}},Y=R!==`data`&&R!==`about`;return D.jsx(w,{open:e,topLayer:!0,sheetClassName:`negotiation-sheet settings-sheet`,renderContent:()=>D.jsxs(`div`,{"data-testid":`settings-sheet`,className:`settings-root`,children:[D.jsxs(`div`,{className:`modal-header`,children:[D.jsxs(`div`,{children:[D.jsx(`h2`,{children:L(`settings.title`)}),D.jsx(`p`,{className:`modal-sub`,children:L(`settings.sub`)})]}),D.jsx(`button`,{type:`button`,className:`modal-close-btn`,onClick:W,"aria-label":L(`common.close`),"data-testid":`settings-close`,children:D.jsx(m,{size:20})})]}),D.jsxs(`div`,{className:`settings-layout`,children:[D.jsx(`nav`,{className:`settings-tabs`,role:`tablist`,children:k.map(e=>D.jsxs(`button`,{type:`button`,role:`tab`,"aria-selected":R===e.id,"data-testid":`settings-tab-${e.id}`,className:`settings-tab ${R===e.id?`active`:``}`,onClick:()=>{z(e.id),V(0)},children:[e.icon,D.jsx(`span`,{children:L(e.label)})]},e.id))}),D.jsxs(`section`,{className:`settings-section settings-panel`,"data-testid":`settings-panel-${R}`,children:[J(),Y&&D.jsxs(`button`,{type:`button`,className:`menu-btn settings-reset`,"data-testid":`settings-reset-${R}`,onClick:()=>q(R),children:[D.jsx(r,{size:14}),D.jsx(`span`,{children:L(`settings.reset`)})]})]})]})]})})}export{L as SettingsSheet};