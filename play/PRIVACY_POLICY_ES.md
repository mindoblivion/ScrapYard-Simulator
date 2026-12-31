# Política de privacidad — Scrap Yard Simulator

_Última actualización: 31 de diciembre de 2026._ Desarrollador: Phatass. Contacto: phatass731@gmail.com._
_Versión en vivo: https://mindoblivion.github.io/scrapyard-privacy/es/ (inglés: https://mindoblivion.github.io/scrapyard-privacy/)_

Scrap Yard Simulator («el juego») está creado por el desarrollador independiente Phatass
(«nosotros»). Esta política explica qué sucede con tu información cuando juegas en Android.

## La versión corta

- **No operamos cuentas, publicidad, analíticas, informes de fallos ni sistemas de seguimiento.** El juego no tiene un sistema de cuentas ni un servidor propio y no nos envía partidas guardadas ni perfiles de trabajadores. Google Play Billing o Amazon Appstore IAP es un servicio de plataforma independiente utilizado para la compra opcional, según la edición de la tienda; a continuación se describe el flujo de datos de compra y propiedad.
- **Tus partidas guardadas permanecen en tu dispositivo.** El progreso, los ajustes y el aspecto de
  tu trabajador se guardan localmente en el almacenamiento privado de la aplicación. Nunca los
  recibimos.
- **Las compras las gestiona la tienda de tu edición.** Google Play gestiona las compras en la edición de Google Play; Amazon Appstore las gestiona en la edición para tabletas Fire. Si compras el Pase de Propietario del Desguace opcional
  de pago único (ID de producto `yard_owner_pass`), el pago lo procesa la tienda de tu edición conforme a sus condiciones y política de privacidad. El juego no recibe ni almacena tu nombre, tu correo electrónico ni tus datos de pago. Solo recibe la información del producto y del derecho de compra necesaria para determinar si el pase pertenece a la misma cuenta de la tienda, también después de reinstalar el juego o en otro dispositivo.

Al comprar o restaurar el pase en la edición de Google Play, la biblioteca Google Play Billing se comunica con Google Play y la aplicación recibe el ID del producto, el estado de compra y el token necesarios para determinar si el pase pertenece al usuario. La aplicación procesa el token en memoria y lo devuelve a Google Play en una solicitud de confirmación de compra. La aplicación no guarda el token ni lo envía a un servidor del desarrollador. Google Play procesa los datos de pago conforme a sus propias condiciones y política de privacidad.\n\nEn la edición para tabletas Amazon Fire, el SDK de Amazon Appstore se comunica con Amazon Appstore. La aplicación recibe un ID de usuario de Amazon específico para la aplicación, el mercado, el SKU del producto, el precio localizado y el estado del recibo/propiedad para mostrar el precio, conceder o restaurar el derecho y detectar compras canceladas. La aplicación solo guarda el ID de usuario de Amazon y un indicador local de propiedad del pase en el almacenamiento privado del dispositivo; los ID de recibo se procesan en memoria para completar la compra con Amazon y no se envían a un servidor del desarrollador. Amazon procesa la información de cuenta y pago conforme a sus condiciones y su [aviso de privacidad](https://www.amazon.com/gp/help/customer/display.html?nodeId=468496).

## Información que el juego guarda en tu dispositivo

| Dato | Para qué | Dónde está |
| --- | --- | --- |
| Partidas guardadas (desguace, dinero, progreso, logros) | Para que puedas seguir jugando | Solo en tu dispositivo |
| Ajustes (idioma, volumen, gráficos, controles) | Para recordar tus preferencias | Solo en tu dispositivo |
| Aspecto de tu trabajador | Para que tu personaje se vea como elegiste | Solo en tu dispositivo |
| Indicador guardado de «pase adquirido» | Para que el pase funcione sin conexión | Solo en tu dispositivo |
| ID de usuario de Amazon específico de la aplicación (solo edición Amazon) | Para vincular el derecho local a la cuenta de Amazon conectada | Solo en tu dispositivo |

Puedes exportar un archivo de partida desde el menú de pausa e importar un archivo que elijas.
Los archivos exportados van donde tú decidas; nunca los vemos. La aplicación desactiva la copia de seguridad en la nube de Android y desactiva la transferencia de datos privados entre dispositivos. Por
tanto, las partidas no se incluyen en las copias de seguridad de Android ni en la transferencia
automática al cambiar de dispositivo. Conserva un archivo exportado en una ubicación que controles
si quieres tener una copia aparte.

## Acceso a la red

La jugabilidad y la gestión de partidas están diseñadas para funcionar sin conexión, y la aplicación no sube partidas guardadas a un servidor del desarrollador. La biblioteca Google Play Billing utiliza la red para obtener detalles del producto, consultar la propiedad y confirmar compras en la edición de Google Play. El SDK de Amazon Appstore utiliza la red para obtener detalles del producto y el historial de compras en la edición para tabletas Fire. Los manifiestos Android correspondientes incluyen los permisos de red necesarios para cada SDK. Las comunicaciones de facturación las gestiona Google Play conforme a la [Política de Privacidad de Google](https://policies.google.com/privacy) o Amazon Appstore conforme a su [aviso de privacidad](https://www.amazon.com/gp/help/customer/display.html?nodeId=468496).

## Permisos

- **Vibración**: para la respuesta háptica opcional (se puede desactivar en Ajustes).
- **Facturación de la tienda y acceso a la red**: Google Play Billing se incluye en la versión de Google Play; Amazon Appstore IAP y sus declaraciones de visibilidad de paquetes se incluyen en la versión para tabletas Fire. Se utilizan para la compra opcional, no para telemetría del juego.

## Menores

El juego no está dirigido a menores de 13 años. El desarrollador no opera cuentas ni recopila partidas guardadas mediante un servidor propio. Si un usuario realiza o restaura la compra opcional, Google Play o Amazon Appstore procesa la información asociada a la compra y a su propiedad mediante su servicio de facturación, sujeto a las condiciones y la política de privacidad del proveedor.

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
