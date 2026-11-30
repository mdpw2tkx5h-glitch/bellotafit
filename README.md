# BellotaFit

App web instalable (PWA) para organizar entrenamientos, registrar el progreso y llevar un registro orientativo de comidas y recordatorios de suplementos. Gratis, sin anuncios y sin cuenta.

## Instalarla en el móvil

**iPhone (Safari):** abre el enlace → botón **Compartir** → **Añadir a pantalla de inicio**. Las notificaciones funcionan en iOS 16.4 o posterior, una vez instalada en la pantalla de inicio.

**Android (Chrome):** abre el enlace → menú **⋮** → **Instalar aplicación** (o **Añadir a pantalla de inicio**).

Cada persona tiene sus propios datos: se guardan solo en su dispositivo.

## Probarla en el ordenador

```powershell
powershell -ExecutionPolicy Bypass -File servir.ps1
```

Después abre http://localhost:5173.

## Archivos

| Archivo | Qué hace |
|---|---|
| `index.html` | Estructura de la app |
| `styles.css` | Diseño (tema oscuro/claro, móvil y escritorio) |
| `app.js` | Toda la lógica: rutinas, sesiones, progreso, comidas, recordatorios y ajustes |
| `sw.js` | Funcionamiento sin conexión y notificaciones |
| `manifest.webmanifest`, `icon*.png`, `icon*.svg` | Instalación como app e iconos |
| `servir.ps1` | Servidor local mínimo para probarla |

## Datos y privacidad

- Todo se guarda en el propio dispositivo (`localStorage`). No hay servidor, cuentas ni terceros.
- Perfil → exportar/importar copia en JSON y borrar datos por categoría o por completo.
- Solo se pide un nombre opcional y la franja de edad (mayor/menor de 18).

## Limitaciones conocidas

- Los recordatorios se lanzan mientras la app está abierta o en segundo plano. Para avisos con la app totalmente cerrada haría falta un servidor de notificaciones push.
- Al no haber cuentas, los datos no se sincronizan entre dispositivos (se pueden mover con exportar/importar).
- La estimación de calorías usa una tabla interna aproximada de alimentos comunes; es orientativa y se puede corregir a mano.
