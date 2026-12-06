// Detalle de un folio. Los botones NO los decide esta pantalla: el back devuelve en `acciones` solo las que esta
// persona puede hacer ahora (según su rol y el estatus del folio), y aquí se pintan tal cual. Cada botón manda
// POST /tickets/{id}/actions y el back responde con el folio ya actualizado.
(function () {
  const { el, date, badge, statusText, ACTION_LABELS } = TH.ui;
  const rol = TH.session.get().user.rol;
  const id = new URLSearchParams(location.search).get('id');
  const error = document.getElementById('error');
  const content = document.getElementById('contenido');
  let ticket = null;

  const PRIORITY = { CRITICA: 'Crítica', ALTA: 'Alta', MEDIA: 'Media', BAJA: 'Baja' };
  const STEP_NAMES = {
    CREATE: 'Folio creado',
    ASSIGN_REVIEWER: 'Enviado a la bandeja de un Liberador',
    RELEASE: 'Liberado y asignado a un agente',
    REJECT: 'Rechazado: pide corrección',
    CANCEL_REVIEW: 'Cancelado en la revisión',
    RESUBMIT: 'Corregido y reenviado',
    RESOLVE: 'Solución entregada',
    CONFIRM: 'Solución confirmada',
  };
  const DONE_MESSAGE = {
    RELEASE: 'Folio liberado y asignado.',
    REJECT: 'Folio rechazado. Se avisó al solicitante.',
    CANCEL_REVIEW: 'Folio cancelado.',
    RESUBMIT: 'Folio corregido y reenviado a revisión.',
    RESOLVE: 'Folio marcado como resuelto.',
    CONFIRM: 'Folio cerrado. ¡Gracias por confirmar!',
  };
  const FINAL = [106, 107, 108]; // ya no corre el reloj del SLA

  function showError(message) {
    error.textContent = message;
    error.classList.remove('hidden');
  }

  // El número de folio (TH-0001) es el que se usa para buscar el folio en la lista
  document.getElementById('copiar').addEventListener('click', async () => {
    if (!ticket) return;
    if (await copyText(ticket.folio)) TH.toast('Folio ' + ticket.folio + ' copiado.');
    else TH.toast('No se pudo copiar. El folio es ' + ticket.folio + '.', 'error');
  });

  /** Copia al portapapeles. Primero el método moderno; si el navegador no lo permite, el método clásico. */
  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      const box = el('textarea');
      box.value = text;
      box.setAttribute('readonly', '');
      box.style.position = 'fixed';
      box.style.opacity = '0';
      document.body.appendChild(box);
      box.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      box.remove();
      return ok;
    }
  }

  // ---------- Pintar el folio ----------
  function render(t) {
    ticket = t;
    document.title = t.folio + ' - TicketHub';
    document.getElementById('folio').textContent = t.folio;
    document.getElementById('titulo').textContent = t.titulo;
    const state = document.getElementById('estado');
    state.textContent = '';
    state.appendChild(badge(t.estatusId, statusText(t, rol)));
    document.getElementById('descripcion').textContent = t.descripcion;

    renderNotes(t);
    renderAttachments(t);
    renderHistory(t);
    renderData(t);
    renderActions(t);
    content.classList.remove('hidden');
  }

  function renderNotes(t) {
    const box = document.getElementById('notas');
    box.textContent = '';
    const notes = [
      ['Solución', t.solucion],
      ['Motivo del rechazo', t.estatusId === 102 ? t.motivoRechazo : null],
      ['Motivo de la cancelación', t.motivoCancelacion],
    ].filter(([, text]) => text);
    notes.forEach(([label, text]) => {
      const note = el('div', 'rounded-lg bg-surface-container-low p-space-md border-l-4 border-primary');
      note.appendChild(el('p', 'font-label-md text-label-md text-on-surface-variant mb-space-xs', label));
      note.appendChild(el('p', 'font-body-md text-body-md text-on-surface whitespace-pre-line break-words', text));
      box.appendChild(note);
    });
    box.classList.toggle('hidden', notes.length === 0);
  }


  // ---------- Archivos adjuntos ----------
  const MAX_FILES = 5;
  const MAX_BYTES = 5 * 1024 * 1024;
  const ALLOWED = ['image/jpeg', 'image/png', 'application/pdf'];
  const ICONS = { 'image/jpeg': 'image', 'image/png': 'image', 'application/pdf': 'picture_as_pdf' };

  const size = (bytes) => (bytes >= 1048576 ? (bytes / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(bytes / 1024)) + ' KB');

  function attachmentError(message) {
    const box = document.getElementById('adjuntos-error');
    box.textContent = message || '';
    box.classList.toggle('hidden', !message);
  }

  function renderAttachments(t) {
    const list = document.getElementById('adjuntos');
    list.textContent = '';
    if (!t.adjuntos.length) {
      list.appendChild(el('li', 'font-body-sm text-body-sm text-on-surface-variant italic', 'Todavía no hay archivos adjuntos.'));
    }
    t.adjuntos.forEach((file) => {
      const item = el('li', 'flex items-center gap-space-md rounded-lg bg-surface-container-low px-space-md py-space-sm');
      item.appendChild(el('span', 'material-symbols-outlined text-[22px] text-primary', ICONS[file.tipo] || 'draft'));
      const text = el('div', 'min-w-0 flex-1');
      text.appendChild(el('p', 'font-title-md text-title-md text-on-surface truncate', file.nombre));
      text.appendChild(el('p', 'font-label-sm text-label-sm text-on-surface-variant',
        size(file.tamano) + ' · ' + file.subidoPor + ' · ' + date(file.creadoEn)));
      item.appendChild(text);
      const download = el('button', 'px-space-md py-space-xs rounded-lg font-label-md text-label-md text-primary hover:bg-surface-container-high', 'Descargar');
      download.type = 'button';
      download.addEventListener('click', () => downloadFile(file, download));
      item.appendChild(download);
      list.appendChild(item);
    });

    // Subir: solo mientras el folio sigue vivo y no se llegó al máximo
    const finished = t.estatusId === 107 || t.estatusId === 108;
    const full = t.adjuntos.length >= MAX_FILES;
    document.getElementById('adjuntos-subir').classList.toggle('hidden', finished || full);
    document.getElementById('adjuntos-ayuda').textContent = finished
      ? 'El folio ya terminó: no admite más archivos.'
      : full ? 'El folio ya tiene el máximo de ' + MAX_FILES + ' archivos.'
        : 'Imágenes JPG o PNG y PDF, de hasta 5 MB. Máximo ' + MAX_FILES + ' archivos por folio.';
  }

  /** La descarga lleva el token, así que no puede ser un enlace simple: se pide el archivo y se guarda desde aquí. */
  async function downloadFile(file, button) {
    attachmentError('');
    button.disabled = true;
    try {
      const blob = await TH.tickets.download(id, file.id);
      const url = URL.createObjectURL(blob);
      const link = el('a');
      link.href = url;
      link.download = file.nombre;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      attachmentError(e.message);
    } finally {
      button.disabled = false;
    }
  }

  async function uploadFile(file) {
    attachmentError('');
    // El back vuelve a revisar todo (incluido el contenido real); esto solo ahorra un viaje con errores evidentes
    if (file.size > MAX_BYTES) return attachmentError('El archivo pesa más de 5 MB.');
    if (file.type && !ALLOWED.includes(file.type)) return attachmentError('Solo se aceptan imágenes JPG o PNG y archivos PDF.');
    const button = document.getElementById('adjuntos-boton');
    button.disabled = true;
    button.lastChild.textContent = 'Subiendo…';
    try {
      await TH.tickets.upload(id, file);
      render(await TH.tickets.get(id));
      TH.toast('Archivo adjuntado.');
    } catch (e) {
      attachmentError(e.message);
    } finally {
      button.disabled = false;
      button.lastChild.textContent = 'Subir archivo';
    }
  }

  document.getElementById('adjuntos-boton').addEventListener('click', () => document.getElementById('archivo').click());
  document.getElementById('archivo').addEventListener('change', (event) => {
    const file = event.target.files[0];
    event.target.value = ''; // permite volver a elegir el mismo archivo
    if (file) uploadFile(file);
  });

  function renderHistory(t) {
    const list = document.getElementById('historial');
    list.textContent = '';
    t.historial.forEach((step) => {
      const item = el('li', 'flex gap-space-md');
      item.appendChild(el('span', 'mt-1.5 w-2.5 h-2.5 rounded-full shrink-0 ' + (step.activo ? 'bg-primary-container' : 'bg-outline-variant')));
      const text = el('div', 'min-w-0');
      const name = rol === 'SOLICITANTE' ? step.etiquetaSolicitante : step.estatus;
      text.appendChild(el('p', 'font-title-md text-title-md ' + (step.activo ? 'text-on-surface' : 'text-on-surface-variant'), name));
      const detail = [STEP_NAMES[step.accion] || step.accion, step.actor].filter(Boolean).join(' · ');
      text.appendChild(el('p', 'font-body-sm text-body-sm text-on-surface-variant', detail));
      text.appendChild(el('p', 'font-label-sm text-label-sm text-outline', date(step.iniciaEn)));
      item.appendChild(text);
      list.appendChild(item);
    });
  }

  function renderData(t) {
    const list = document.getElementById('datos');
    list.textContent = '';
    const overdue = t.limiteResolucionEn && !FINAL.includes(t.estatusId) && new Date(t.limiteResolucionEn) < new Date();
    const rows = [
      ['Categoría', t.categoria],
      ['Prioridad', PRIORITY[t.prioridad]],
      ['Creado por', t.numeroCreador && 'Usuario ' + t.numeroCreador],
      ['Revisor', t.numeroRevisor && 'Usuario ' + t.numeroRevisor],
      ['Agente', t.numeroAgente && 'Usuario ' + t.numeroAgente],
      ['Responder antes de', t.limiteRespuestaEn && date(t.limiteRespuestaEn)],
      ['Resolver antes de', t.limiteResolucionEn && (date(t.limiteResolucionEn) + (overdue ? ' (vencido)' : ''))],
      ['Creado', date(t.creadoEn)],
      ['Última actualización', date(t.actualizadoEn)],
    ].filter(([, value]) => value);
    rows.forEach(([label, value]) => {
      const row = el('div', 'flex justify-between gap-space-md');
      row.appendChild(el('dt', 'text-on-surface-variant', label));
      row.appendChild(el('dd', 'text-on-surface text-right' + (String(value).includes('(vencido)') ? ' text-error font-semibold' : ''), value));
      list.appendChild(row);
    });
  }

  function renderActions(t) {
    document.getElementById('significado').textContent = t.significadoEstatus;
    const box = document.getElementById('acciones');
    box.textContent = '';
    if (!t.acciones.length) {
      box.appendChild(el('p', 'font-body-sm text-body-sm text-on-surface-variant italic',
        'No tienes acciones disponibles en este estado.'));
      return;
    }
    t.acciones.forEach((action, index) => {
      const primary = ['RELEASE', 'RESOLVE', 'CONFIRM', 'RESUBMIT'].includes(action);
      const danger = action === 'CANCEL_REVIEW';
      const button = el('button', 'w-full px-space-xl py-space-md rounded-lg font-title-md text-title-md transition-colors '
        + (primary ? 'bg-primary-container text-on-primary-container hover:bg-primary'
          : danger ? 'border border-error text-error hover:bg-error-container'
            : 'border border-outline-variant text-on-surface hover:bg-surface-container-low'), ACTION_LABELS[action] || action);
      button.type = 'button';
      button.addEventListener('click', () => openAction(action));
      box.appendChild(button);
    });
  }

  // ---------- Ventana de cada acción ----------
  function field(label, control, hint) {
    const wrap = el('label', 'flex flex-col gap-space-xs');
    wrap.appendChild(el('span', 'font-label-md text-label-md text-on-surface font-medium', label));
    wrap.appendChild(control);
    if (hint) wrap.appendChild(el('span', 'font-label-sm text-label-sm text-on-surface-variant', hint));
    return wrap;
  }
  const INPUT = 'px-3.5 rounded-lg bg-surface-container-low text-on-surface font-body-md text-body-md outline-none focus:ring-2 focus:ring-primary/20';
  const textarea = (max, rows = 4, value = '') => {
    const t = el('textarea', 'p-3.5 min-h-[110px] ' + INPUT);
    t.maxLength = max; t.rows = rows; t.value = value;
    return t;
  };

  /** Arma los campos de cada acción y devuelve cómo leer lo que se escribió (o un error si falta algo). */
  async function buildForm(action, t) {
    switch (action) {
      case 'RELEASE': {
        const agents = await TH.users.agents(t.idCreador);
        const select = el('select', 'h-10 ' + INPUT);
        agents.forEach((a) => {
          const option = el('option', '', a.nombre + ' · ' + a.pendientes + (a.pendientes === 1 ? ' pendiente' : ' pendientes'));
          option.value = a.id;
          select.appendChild(option);
        });
        if (!agents.length) {
          return { intro: 'No hay agentes disponibles en este momento (están bloqueados, de vacaciones o es el creador del folio).', nodes: [], blocked: true };
        }
        return { intro: 'Elige al agente que atenderá el folio. Aparecen primero los que tienen menos pendientes.',
          nodes: [field('Agente', select)], collect: () => ({ agentId: Number(select.value) }) };
      }
      case 'REJECT':
      case 'CANCEL_REVIEW': {
        const reason = textarea(500);
        return { intro: action === 'REJECT'
            ? 'El solicitante recibirá el motivo por correo y tendrá 7 días para corregir el folio.'
            : 'El folio quedará cancelado y ya no admitirá cambios.',
          nodes: [field('Motivo', reason, 'Obligatorio, hasta 500 caracteres.')],
          collect: () => {
            if (!reason.value.trim()) throw new Error('Escribe el motivo.');
            return { reason: reason.value.trim() };
          } };
      }
      case 'RESOLVE': {
        const solution = textarea(2000, 5);
        return { intro: 'Describe cómo quedó resuelto. El solicitante la verá y podrá confirmarla.',
          nodes: [field('Solución', solution, 'Obligatoria, hasta 2000 caracteres.')],
          collect: () => {
            if (!solution.value.trim()) throw new Error('Escribe la solución.');
            return { solution: solution.value.trim() };
          } };
      }
      case 'RESUBMIT': {
        const categories = await TH.categories.list();
        const titleInput = el('input', 'h-10 ' + INPUT);
        titleInput.maxLength = 120; titleInput.value = t.titulo;
        const description = textarea(5000, 6, t.descripcion);
        const select = el('select', 'h-10 ' + INPUT);
        categories.forEach((c) => {
          const option = el('option', '', c.nombre);
          option.value = c.id;
          if (c.id === t.idCategoria) option.selected = true;
          select.appendChild(option);
        });
        return { intro: 'Corrige lo que pidió el Liberador y vuelve a enviarlo. Solo se guardan los cambios que hagas.',
          nodes: [field('Asunto', titleInput), field('Categoría', select), field('Descripción', description)],
          collect: () => {
            if (!titleInput.value.trim() || !description.value.trim()) throw new Error('El asunto y la descripción no pueden quedar vacíos.');
            return { titulo: titleInput.value.trim(), descripcion: description.value.trim(), idCategoria: Number(select.value) };
          } };
      }
      case 'CONFIRM':
        return { intro: 'Si la solución resolvió tu problema, confirma para cerrar el folio. Después ya no se puede cambiar.', nodes: [], collect: () => ({}) };
      default:
        return { intro: '', nodes: [], collect: () => ({}) };
    }
  }

  async function openAction(action) {
    const overlay = el('div', 'fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-space-xl');
    const card = el('div', 'w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl bg-surface-container-lowest shadow-xl p-space-xl space-y-space-md');
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');
    card.appendChild(el('h2', 'font-headline-sm text-headline-sm text-on-surface', ACTION_LABELS[action]));
    const intro = el('p', 'font-body-md text-body-md text-on-surface-variant', 'Cargando…');
    card.appendChild(intro);
    const fields = el('div', 'space-y-space-md');
    card.appendChild(fields);
    const problem = el('p', 'hidden font-label-md text-label-md text-error');
    problem.setAttribute('role', 'alert');
    card.appendChild(problem);
    const buttons = el('div', 'flex justify-end gap-space-md pt-space-sm');
    const cancel = el('button', 'px-space-xl py-space-sm rounded-lg font-title-md text-title-md text-on-surface-variant hover:bg-surface-container-low', 'Cancelar');
    cancel.type = 'button';
    const confirm = el('button', 'px-space-xl py-space-sm rounded-lg bg-primary-container text-on-primary-container font-title-md text-title-md hover:bg-primary disabled:opacity-60', 'Confirmar');
    confirm.type = 'button';
    confirm.disabled = true;
    buttons.append(cancel, confirm);
    card.appendChild(buttons);
    overlay.appendChild(card);
    document.body.appendChild(overlay);

    const close = () => { overlay.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    cancel.addEventListener('click', close);
    overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) close(); });

    let form;
    try {
      form = await buildForm(action, ticket);
    } catch (e) {
      intro.textContent = e.message;
      return;
    }
    intro.textContent = form.intro;
    form.nodes.forEach((n) => fields.appendChild(n));
    if (form.blocked) return;
    confirm.disabled = false;
    // Al volver a escribir, el aviso de error anterior ya no aplica
    fields.addEventListener('input', () => problem.classList.add('hidden'));
    const first = fields.querySelector('textarea, input, select');
    if (first) first.focus();

    confirm.addEventListener('click', async () => {
      problem.classList.add('hidden');
      let data;
      try {
        data = form.collect();
      } catch (e) {
        problem.textContent = e.message;
        problem.classList.remove('hidden');
        return;
      }
      confirm.disabled = true;
      confirm.textContent = 'Enviando…';
      try {
        const updated = await TH.tickets.act(id, Object.assign({ action }, data));
        close();
        render(updated);
        TH.toast(DONE_MESSAGE[action] || 'Listo.');
      } catch (e) {
        problem.textContent = e.message;
        problem.classList.remove('hidden');
        confirm.disabled = false;
        confirm.textContent = 'Confirmar';
        // Si alguien más cambió el folio (409), se recarga para mostrar cómo quedó
        if (e.status === 409 || e.status === 403) {
          TH.tickets.get(id).then(render).catch(() => {});
        }
      }
    });
  }

  // ---------- Carga inicial ----------
  if (!id) {
    showError('Falta indicar el folio.');
  } else {
    TH.tickets.get(id).then(render).catch((e) => showError(e.status === 404 ? 'No encontramos ese folio, o no tienes permiso para verlo.' : e.message));
  }
  TH.ui.markActive();
})();
