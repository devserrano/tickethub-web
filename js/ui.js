// Ayudantes de interfaz para las pantallas de folios. Requiere api.js y app.js cargados antes.
// Todo el texto que viene del servidor se escribe con textContent (nunca con innerHTML): si alguien escribe
// "<script>" en un título o una descripción, se muestra como texto y no se ejecuta.
(function () {
  const TH = (window.TH = window.TH || {});

  // Color de cada estatus (el id lo define la tabla `estatus` del back)
  const BADGE = {
    101: 'bg-surface-container-high text-on-surface-variant',
    102: 'bg-tertiary-fixed text-on-tertiary-fixed-variant',
    103: 'bg-primary-fixed text-on-primary-fixed-variant',
    104: 'bg-primary-container text-on-primary-container',
    105: 'bg-tertiary-fixed text-on-tertiary-fixed-variant',
    106: 'bg-secondary-container text-on-secondary-container',
    107: 'bg-surface-container-highest text-on-surface',
    108: 'bg-error-container text-on-error-container',
  };

  const ACTION_LABELS = {
    RELEASE: 'Liberar y asignar a un agente',
    REJECT: 'Rechazar y pedir corrección',
    CANCEL_REVIEW: 'Cancelar el folio',
    RESUBMIT: 'Corregir y reenviar',
    RESOLVE: 'Marcar como resuelto',
    CONFIRM: 'Confirmar la solución',
  };

  TH.ui = {
    ACTION_LABELS,

    /** Crea un elemento con clases y texto (texto plano, nunca HTML). */
    el(tag, className, text) {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (text !== undefined && text !== null) node.textContent = text;
      return node;
    },

    /** "2 dic 2026, 18:35" en la hora de quien mira (el back guarda en UTC). */
    date(iso) {
      if (!iso) return '—';
      return new Date(iso).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });
    },

    badge(estatusId, text) {
      return TH.ui.el('span', 'inline-flex items-center px-space-md py-0.5 rounded-full font-label-md text-label-md whitespace-nowrap '
        + (BADGE[estatusId] || BADGE[101]), text);
    },

    /** Quien solo es solicitante ve las etiquetas pensadas para él ("Esperando tu respuesta"); el personal, el nombre del estatus. */
    statusText(item, rol) {
      return rol === 'SOLICITANTE' ? item.etiquetaSolicitante : item.estatus;
    },

    /** Marca en el menú lateral la opción de la pantalla actual. */
    markActive() {
      const here = location.pathname.split('/').pop() + location.search;
      document.querySelectorAll('aside nav a').forEach((link) => {
        const active = link.getAttribute('href') === here;
        link.classList.toggle('bg-surface-container-high', active);
        link.classList.toggle('text-primary', active);
        link.classList.toggle('font-title-md', active);
        link.classList.toggle('text-on-surface-variant', !active);
        if (active) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      });
    },
  };
})();
