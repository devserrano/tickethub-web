# TicketHub · Aplicación web

Interfaz web de TicketHub, una mesa de ayuda donde cada solicitud (folio) se revisa, se asigna a un agente y se resuelve.

- Aplicación: <https://devserrano.github.io/tickethub-web/login.html>
- API y documentación del proyecto: <https://github.com/devserrano/TicketHub>

## Tecnologías

HTML, Tailwind CSS y JavaScript sin frameworks. Publicada en GitHub Pages.

## Pantallas

| Archivo | Pantalla |
| --- | --- |
| `login.html`, `registro.html` | Inicio de sesión y registro |
| `recuperar.html`, `restablecer.html` | Recuperación de contraseña |
| `dashboard.html` | Resumen de folios |
| `tickets.html` | Listas por rol, búsqueda y reporte en Excel |
| `nuevo-ticket.html` | Alta de folio con archivos adjuntos |
| `ticket.html` | Detalle, historial, adjuntos y acciones |
| `perfil.html` | Datos de la cuenta y cambio de contraseña |

## Ejecutar en local

Con la API corriendo en `http://localhost:8080`, desde esta carpeta:

```bash
python3 -m http.server 5173
```

Abre <http://localhost:5173/login.html>. La dirección de la API se elige sola según dónde se abra la aplicación (`js/config.js`).
