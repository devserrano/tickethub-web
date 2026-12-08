// Lista de folios. Una sola pantalla que cambia según el rol y el `scope` de la URL:
//   MINE (los que creé) · INBOX (mi bandeja de revisión) · ASSIGNED (mis pendientes) · ALL (todos, solo Administrador)
// Qué puede ver cada rol lo decide el back (devuelve 403 si no corresponde); aquí solo se ofrecen las pestañas que sí.
(function () {
  const { el, date, badge, statusText } = TH.ui;
  const rol = TH.session.get().user.rol;
  const PAGE_SIZE = 10;

  const PRIORITY = { CRITICA: 'Crítica', ALTA: 'Alta', MEDIA: 'Media', BAJA: 'Baja' };
  const SCOPES = {
    ALL: { label: 'Todos los folios', desc: 'Todos los folios del sistema.', roles: ['ADMINISTRADOR'], empty: 'Todavía no hay folios.' },
    INBOX: { label: 'Bandeja de revisión', desc: 'Folios que esperan tu revisión: libéralos a un agente, recházalos o cancélalos.', roles: ['LIBERADOR', 'ADMINISTRADOR'], empty: 'No tienes folios por revisar.' },
    ASSIGNED: { label: 'Mis pendientes', desc: 'Folios que tienes en atención.', roles: ['AGENTE', 'ADMINISTRADOR'], empty: 'No tienes folios pendientes.' },
    MINE: { label: 'Mis folios', desc: 'Los folios que tú creaste.', roles: ['SOLICITANTE', 'LIBERADOR', 'AGENTE', 'ADMINISTRADOR'], empty: 'Todavía no has creado ningún folio.' },
  };

  const params = new URLSearchParams(location.search);
  const allowed = (key) => SCOPES[key] && SCOPES[key].roles.includes(rol);
  const scope = allowed(params.get('scope')) ? params.get('scope') : TH.homeScope(rol);
  const page = Math.max(parseInt(params.get('page'), 10) || 0, 0);

  document.getElementById('titulo').textContent = SCOPES[scope].label;
  document.getElementById('subtitulo').textContent = SCOPES[scope].desc;
  document.title = SCOPES[scope].label + ' - TicketHub';

  // Pestañas: solo las listas que este rol puede ver
  const tabs = document.getElementById('pestanas');
  Object.keys(SCOPES).filter(allowed).forEach((key) => {
    const active = key === scope;
    const tab = el('a', 'px-space-xl py-space-sm rounded-full font-label-md text-label-md transition-colors '
      + (active ? 'bg-primary text-on-primary' : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high'), SCOPES[key].label);
    tab.href = 'tickets.html?scope=' + key;
    if (active) tab.setAttribute('aria-current', 'page');
    tabs.appendChild(tab);
  });

  const showCreator = scope !== 'MINE';
  const columns = ['Folio', 'Asunto', 'Estado', 'Prioridad'].concat(showCreator ? ['Creado por'] : [], ['Fecha']);
  const header = document.getElementById('encabezado');
  columns.forEach((name) => header.appendChild(el('th', 'px-space-xl py-space-md font-semibold', name)));

  const body = document.getElementById('filas');
  const empty = document.getElementById('vacio');
  const error = document.getElementById('error');
  const pager = document.getElementById('paginacion');

  function row(item) {
    const tr = el('tr', 'border-t border-outline-variant/30 hover:bg-surface-container-low cursor-pointer transition-colors');
    const go = () => (location.href = 'ticket.html?id=' + item.id);
    tr.addEventListener('click', go);

    const folio = el('td', 'px-space-xl py-space-md');
    const link = el('a', 'font-title-md text-title-md text-primary hover:underline', item.folio);
    link.href = 'ticket.html?id=' + item.id;
    link.addEventListener('click', (e) => e.stopPropagation());
    folio.appendChild(link);
    tr.appendChild(folio);

    tr.appendChild(el('td', 'px-space-xl py-space-md font-body-md text-body-md text-on-surface max-w-md truncate', item.titulo));
    const state = el('td', 'px-space-xl py-space-md');
    state.appendChild(badge(item.estatusId, statusText(item, rol)));
    tr.appendChild(state);
    tr.appendChild(el('td', 'px-space-xl py-space-md font-body-md text-body-md text-on-surface-variant', PRIORITY[item.prioridad] || '—'));
    if (showCreator) tr.appendChild(el('td', 'px-space-xl py-space-md font-body-md text-body-md text-on-surface-variant', item.creador));
    tr.appendChild(el('td', 'px-space-xl py-space-md font-body-md text-body-md text-on-surface-variant whitespace-nowrap', date(item.creadoEn)));
    return tr;
  }

  function renderPager(data) {
    pager.textContent = '';
    if (!data.totalElements) return;
    const from = data.page * data.size + 1;
    const to = Math.min((data.page + 1) * data.size, data.totalElements);
    pager.appendChild(el('span', '', 'Mostrando ' + from + '–' + to + ' de ' + data.totalElements));
    const nav = el('div', 'flex gap-space-sm');
    const link = (label, target, enabled) => {
      const a = el(enabled ? 'a' : 'span', 'px-space-xl py-space-sm rounded-lg ' + (enabled
        ? 'bg-surface-container-low text-on-surface hover:bg-surface-container-high'
        : 'text-outline opacity-60'), label);
      if (enabled) a.href = 'tickets.html?scope=' + scope + '&page=' + target;
      return a;
    };
    nav.appendChild(link('Anterior', data.page - 1, data.page > 0));
    nav.appendChild(link('Siguiente', data.page + 1, data.page + 1 < data.totalPages));
    pager.appendChild(nav);
  }

  const loadingRow = el('tr');
  const loadingCell = el('td', 'px-space-xl py-space-xl text-on-surface-variant', 'Cargando…');
  loadingCell.colSpan = columns.length;
  loadingRow.appendChild(loadingCell);
  body.appendChild(loadingRow);

  TH.tickets.list(scope, page, PAGE_SIZE).then((data) => {
    body.textContent = '';
    if (!data.totalElements) {
      empty.textContent = SCOPES[scope].empty;
      empty.classList.remove('hidden');
      return;
    }
    data.content.forEach((item) => body.appendChild(row(item)));
    renderPager(data);
  }).catch((e) => {
    body.textContent = '';
    error.textContent = e.message;
    error.classList.remove('hidden');
  });

  // Buscar un folio por su número: acepta "TH-0001", "th-1" o solo "1". Abre el detalle; si no existe o no
  // tienes permiso de verlo, el detalle lo dice (404).
  document.getElementById('buscar').addEventListener('submit', (event) => {
    event.preventDefault();
    const match = /^\s*(?:TH[-\s]?)?0*(\d{1,10})\s*$/i.exec(document.getElementById('buscar-folio').value);
    if (!match || Number(match[1]) === 0) {
      error.textContent = 'Escribe un folio como TH-0001, o solo su número.';
      error.classList.remove('hidden');
      return;
    }
    location.href = 'ticket.html?id=' + Number(match[1]);
  });

  // Reporte en Excel: solo el Administrador ve el botón (y el back lo vuelve a exigir: otro rol recibe 403)
  const reportButton = document.getElementById('reporte');
  if (rol === 'ADMINISTRADOR') {
    reportButton.classList.remove('hidden');
    reportButton.classList.add('inline-flex');
  }
  reportButton.addEventListener('click', async () => {
    const label = reportButton.lastElementChild;
    reportButton.disabled = true;
    label.textContent = 'Generando…';
    try {
      const blob = await TH.reports.tickets();
      const url = URL.createObjectURL(blob);
      const link = el('a');
      link.href = url;
      // La fecha local de quien lo descarga (toISOString daría la de UTC, que cerca de la medianoche es otro día)
      const now = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      link.download = 'reporte-folios-' + now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()) + '.xlsx';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      error.textContent = e.message;
      error.classList.remove('hidden');
    } finally {
      reportButton.disabled = false;
      label.textContent = 'Descargar reporte (Excel)';
    }
  });

  TH.ui.markActive();
})();
