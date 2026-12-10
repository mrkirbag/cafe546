# 📖 Manual de Uso — Café 546
### Guía completa y detallada para el personal del sistema

---

> **¿Para quién es este manual?**
> Para todo el equipo: **Administradores, Cajeros, Meseros y Cocina**. Aquí encontrarás paso a paso cómo operar cada módulo del sistema, adaptado al flujo real de **Café 546**.

---

## Índice

1. [¿Qué es este sistema?](#qué-es-este-sistema)
2. [Cómo entrar al sistema](#cómo-entrar-al-sistema)
3. [Carta Pública y Pedidos Online](#carta-pública-y-pedidos-online)
4. [Panel Principal](#panel-principal)
5. [Mesas](#mesas)
6. [Domicilios y Para llevar](#domicilios-y-para-llevar)
7. [Comandas](#comandas)
8. [Cocina (Monitor en vivo)](#cocina-monitor-en-vivo)
9. [Caja y Propinas por moneda](#caja-y-propinas-por-moneda)
10. [Propinas y Reparto Manual](#propinas-y-reparto-manual)
11. [Facturas](#facturas)
12. [Catálogo de Productos](#catálogo-de-productos)
13. [Inventario](#inventario)
14. [Flujo de Caja](#flujo-de-caja)
15. [Reportes](#reportes)
16. [Tasas de Cambio](#tasas-de-cambio)
17. [Usuarios y Roles](#usuarios-y-roles)
18. [Cerrar sesión](#cerrar-sesión)
19. [Preguntas frecuentes](#preguntas-frecuentes)

---

## ¿Qué es este sistema?

Es el sistema integral de **Café 546** para gestionar la carta pública digital, pedidos online por WhatsApp, comandas en mesa, domicilios, cobro en caja multimoneda (**USD** como moneda principal, **COP** y **BS**), propinas, inventario, flujo de caja y reportes.

---

## Cómo entrar al sistema

1. Abre el navegador y entra a `/login` (o haz clic en **"Acceso personal"** en el pie de página de la carta pública).
2. Escribe tu **usuario** y **contraseña**.
3. Haz clic en **"Iniciar sesión"**.

> 💡 Si olvidaste tus credenciales, pídele al administrador que restablezca tu contraseña en **Usuarios**.

---

## Carta Pública y Pedidos Online

**¿Qué ve el cliente en `/`?**

- **Selector multimoneda (`USD` | `COP` | `BS`)**: en la barra superior, el cliente puede cambiar la moneda en tiempo real. La moneda base del sistema es **USD ($)**.
- **Galería del local**: carrusel automático de fotografías con vista ampliada (lightbox) al hacer clic.
- **Menú por categorías**: cada categoría se muestra como un carrusel horizontal con buscador y filtros rápidos.
- **Detalle del producto (`/producto/[id]`)**: el cliente elige la cantidad y adicionales disponibles.
- **Carrito lateral (`Mi pedido`)**:
  - Incluye el carrusel **"No olvides llevar"** con hasta 5 recomendaciones rápidas.
  - Si el administrador oculta un producto mientras el cliente lo tenía en el carrito, al abrir el carrito el sistema lo retira automáticamente y muestra un aviso.
  - Al confirmar, el pedido se registra y se envía por **WhatsApp**.

---

## Panel Principal

Al iniciar sesión verás el **Panel Principal** con un resumen en vivo de:
- Estado de las **mesas** del local.
- **Domicilios y pedidos para llevar** activos.
- En el menú lateral izquierdo tienes acceso a los módulos habilitados según tu rol.

---

## Mesas

**¿Para qué sirve?**
Gestionar la ocupación y limpieza de las mesas del local.

**Estados de una mesa:**
- 🟢 **Libre**: disponible para abrir una nueva comanda.
- 🔴 **Ocupada**: tiene una comanda activa pendiente de cobro.
- 🟡 **Limpieza**: al cobrar una comanda de mesa, la mesa pasa automáticamente a **limpieza**; cuando esté lista, márcala como **Libre** desde **Mesas**.

---

## Domicilios y Para llevar

**¿Para qué sirve?**
Crear y gestionar pedidos para enviar a domicilio o retirar en tienda.

**¿Cómo crear un pedido?**
1. Ve a **Domicilios** en el menú.
2. Haz clic en **"Nuevo domicilio"**.
3. Selecciona la modalidad (**Domicilio** o **Para llevar**), escribe nombre, teléfono, dirección (si aplica) y modalidad de cobro (**Contra entrega** o **Prepagado**).
4. Si aplica costo de envío, puedes ingresarlo al crearlo o asignarlo luego con el botón **"Asignar delivery"** mientras no esté cobrado.

**¿Cómo avisar al cliente por WhatsApp?**
Una vez preparado o despachado, usa el botón **"Avisar por WhatsApp"** para abrir el mensaje prellenado con los datos del cliente.

---

## Comandas

**¿Para qué sirve?**
Crear pedidos, agregar o quitar productos y gestionar tickets.

**Flujo paso a paso:**
1. Ve a **Comandas** y selecciona **"Nueva comanda"** (o abre una desde **Mesas**).
2. Agrega los productos y adicionales que pida el cliente.
3. **Impresión flexible (antes o después de cobrar)**:
   - Mientras está `pendiente` (antes de cobrar), tienes disponibles **Ticket de cocina** (para preparar de una vez) e **Imprimir ticket** (pre-cuenta).
   - Después de cobrar (`entregado`), también puedes volver a abrir **Ver ticket de cocina**.

---

## Cocina (Monitor en vivo)

**¿Para qué sirve?**
Es el monitor de preparación para barra y cocina.

**Flujo optimizado:**
- Cuando una comanda se cobra en caja, pasa **directamente a `entregado`** sin requerir un clic obligatorio de "Marcar listo".
- La pantalla de **Cocina** muestra los pedidos cobrados de las **últimas 2 horas** (y cualquier comanda legacy que siga en preparación).
- Para pedidos de mesa se muestra el indicador **Cobrado y despachado**; para domicilios o para llevar aparece el botón directo **Avisar por WhatsApp**.

---

## Caja y Propinas por moneda

**¿Para qué sirve?**
Abrir/cerrar turno, cobrar pedidos con uno o varios métodos de pago y registrar propinas.

### Abrir la caja
1. Ve a **Caja** al iniciar el turno.
2. Ingresa el saldo inicial en **COP** y/o **USD**.
3. Haz clic en **"Abrir caja"**.

> ⚠️ **Importante:** Con la caja cerrada no se pueden cobrar comandas.

### Cobrar un pedido y registrar propinas
1. En **Caja**, haz clic sobre el pedido pendiente a cobrar.
2. Elige uno o varios métodos de pago (puedes combinar métodos con **"Agregar otro pago"**):
   - Efectivo (COP), Nequi, Bancolombia, Punto de Venta, Pago Móvil, USD Efectivo, Zelle, Binance USDT o Divisas.
   - Si pagan en efectivo por un monto mayor, el sistema calcula automáticamente el **vuelto**.
3. **Propinas por moneda (opcional)**: en la sección de propinas dentro de la ventana de cobro, puedes ingresar el monto recibido en **USD ($)**, **COP ($)** y/o **BS (Bs.)**. Las propinas se registran por separado y no alteran el total de ventas.
4. Haz clic en **"Confirmar cobro"**. Al instante podrás ver o imprimir el ticket de venta.

### Cerrar la caja
1. Al final del turno ve a **Caja** y pulsa **"Cerrar caja"**.
2. Ingresa el conteo físico en COP y USD. El sistema calcula las diferencias y guarda el resumen del turno.

---

## Propinas y Reparto Manual

> ⚠️ **Solo Administrador**

**¿Para qué sirve?**
Consultar todas las propinas recibidas en un rango exacto de fecha y hora y calcular el reparto manual entre el personal.

**¿Cómo se usa?**
1. Ve a **Estadísticas y reportes → Propinas**.
2. Filtra por **fecha y hora (`Desde` / `Hasta`)** o usa los atajos (**Hoy**, **Últimas 12 h**, **Esta semana**, **Este mes**).
3. Verás los totales separados por moneda (**USD**, **COP**, **BS**) y el **Equivalente total** en USD.
4. En **Subdividir manualmente entre empleados**:
   - Activa o desactiva empleados del sistema, o agrega personas manualmente (ej. apoyo de cocina).
   - Elige modo **Por %** (ej. 60% / 40%) o **Por montos** (ingresando USD, COP y BS directo para cada persona).
   - Usa **Igualar** si deseas repartir en partes iguales como punto de partida.
5. En la tabla inferior ves el detalle de cada propina con enlace directo a su comanda.

---

## Facturas

**¿Para qué sirve?**
Consultar el historial de comandas cobradas, filtrarlas por fecha o buscador y reimprimir el ticket de venta.

---

## Catálogo de Productos

> ⚠️ **Solo Administrador**

**¿Para qué sirve?**
Administrar los productos que aparecen en la carta pública y en las comandas.

- **Crear / Editar**: configura nombre, precio en **USD**, categoría, imagen, descripción y vínculo opcional a inventario.
- **Ojito de visualización (`Mostrar / Ocultar`)**: cada producto tiene un botón con icono de ojo en la tabla para ocultarlo o mostrarlo al instante en la página pública sin necesidad de borrarlo.

---

## Inventario

**¿Para qué sirve?**
Llevar el control manual de insumos y existencias (cajas, unidades, bolsas, kg, litros) con alertas de stock mínimo y registro de entradas/salidas.

---

## Flujo de Caja

> ⚠️ **Solo Administrador**

**¿Para qué sirve?**
Consultar los movimientos de dinero por turno de caja, cierres, balances y exportar el detalle de órdenes del día en PDF.

---

## Reportes

> ⚠️ **Solo Administrador**

**¿Para qué sirve?**
Visualizar métricas de ventas por período, productos más vendidos, ventas por método de pago y exportación a PDF.

---

## Tasas de Cambio

> ⚠️ **Solo Administrador**

**¿Para qué sirve?**
Configurar las tasas de conversión desde **USD** (moneda principal):
- **Tasa COP**: valor en pesos colombianos por `1 USD`.
- **Tasa BS**: valor en bolívares por `1 USD`.
Ambas conversiones multiplican el monto en USD por la tasa configurada.

---

## Usuarios y Roles

> ⚠️ **Solo Administrador**

Permite crear cuentas y asignar permisos:
- **Administrador**: acceso completo a todos los módulos (incluyendo Propinas, Catálogo, Inventario, Flujo de caja, Reportes, Tasas y Usuarios).
- **Cajero**: Panel Principal, Mesas, Domicilios, Comandas, Caja y Facturas.
- **Mesero**: Panel Principal, Mesas, Domicilios, Comandas y Cocina.
- **Cocina**: Monitor de Cocina.

---

## Cerrar sesión

Al final del menú lateral izquierdo verás tu usuario y rol. Haz clic en **"Cerrar sesión"** al terminar tu turno.

---

## Preguntas frecuentes

- **¿Puedo imprimir el ticket de cocina antes de cobrar?**
  Sí. En el detalle de la comanda (`pendiente`) tienes el botón **Ticket de cocina** antes de pasar por caja, y también **Ver ticket de cocina** después de cobrar.
- **¿Por qué no me deja cobrar una comanda?**
  Verifica en **Caja** que haya un turno abierto.
- **¿Si oculto un producto con el ojito, qué pasa si un cliente lo tenía en su carrito?**
  No aparece en la carta pública y, en cuanto el cliente abra su carrito, el sistema lo retira automáticamente avisándole que ya no está disponible.
- **¿Cómo se calculan las tasas de cambio?**
  La moneda base es **USD**. Tanto **COP** como **BS** se calculan multiplicando el valor en USD por la tasa correspondiente.

---

*Manual de uso — Café 546 · Barrio Obrero, San Cristóbal, Venezuela*
