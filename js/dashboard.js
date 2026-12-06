// Dashboard: los números de quien lo abre, calculados por el back solo con los folios que esa persona puede ver.
(function () {
  const { el, date, badge } = TH.ui;
  const user = TH.session.get().user;
  const rol = user.rol;
  const PRIORITY = { CRITICA: 'Crítica', ALTA: 'Alta', MEDIA: 'Media', BAJA: 'Baja' };
  // A qué lista lleva la tarjeta "para ti" de cada rol
  const SCOPE = { SOLICITANTE: 'MINE', LIBERADOR: 'INBOX', AGENTE: 'ASSIGNED', ADMINISTRADOR: 'ALL' };

  document.getElementById('saludo').textContent = 'Hola, ' + user.nombres;
  document.getElementById('subtitulo').textContent = 'Resumen de ' + (rol === 'ADMINISTRADOR' ? 'todos los folios del sistema' : 'tus folios');

  function card(label, value, icon, alert) {
    const box = el('div', 'rounded-xl border p-space-xl ' + (alert ? 'border-error bg-error-container' : 'border-outline-variant/40'));
    const top = el('div', 'flex items-center justify-between');
    top.appendChild(el('p', 'font-label-md text-label-md ' + (alert ? 'text-on-error-container' : 'text-on-surface-variant'), label));
    top.appendChild(el('span', 'material-symbols-outlined text-[20px] ' + (alert ? 'text-on-error-container' : 'text-primary'), icon));
    box.appendChild(top);
    box.appendChild(el('p', 'font-display-lg text-display-lg mt-space-sm ' + (alert ? 'text-on-error-container' : 'text-on-surface'), String(value)));
    return box;
  }

  function render(d) {
    // Tarjeta destacada: lo que le toca hacer ahora
    const forYou = document.getElementById('para-ti');
    forYou.href = 'tickets.html?scope=' + SCOPE[rol];
    document.getElementById('para-ti-numero').textContent = d.paraTi;
    document.getElementById('para-ti-etiqueta').textContent = d.paraTiEtiqueta;

    const cards = document.getElementById('tarjetas');
    cards.append(
      card('Folios abiertos', d.abiertos, 'inbox', false),
      card('En atención', d.enAtencion, 'engineering', false),
      card('Resueltos o cerrados', d.resueltos, 'task_alt', false),
      card('Vencidos (SLA)', d.vencidos, 'alarm', d.vencidos > 0));

    // Barras: un estatus por línea, proporcional al que más folios tiene
    const max = Math.max(1, ...d.porEstatus.map((s) => s.cantidad));
    const bars = document.getElementById('estatus');
    d.porEstatus.forEach((s) => {
      const row = el('div');
      const label = el('div', 'flex justify-between font-body-sm text-body-sm mb-1');
      label.appendChild(el('span', 'text-on-surface', rol === 'SOLICITANTE' ? s.etiquetaSolicitante : s.nombre));
      label.appendChild(el('span', 'text-on-surface-variant font-semibold', String(s.cantidad)));
      const track = el('div', 'h-2 rounded-full bg-surface-container-high overflow-hidden');
      const fill = el('div', 'h-2 rounded-full bg-primary-container');
      fill.style.width = (s.cantidad / max * 100) + '%';
      track.appendChild(fill);
      row.append(label, track);
      bars.appendChild(row);
    });

    // Los últimos folios
    const list = document.getElementById('recientes');
    d.recientes.forEach((t) => {
      const item = el('li');
      const link = el('a', 'flex items-center justify-between gap-space-md py-space-md hover:bg-surface-container-low rounded-lg px-space-sm transition-colors');
      link.href = 'ticket.html?id=' + t.id;
      const text = el('div', 'min-w-0');
      text.appendChild(el('p', 'font-title-md text-title-md text-on-surface truncate', t.folio + ' · ' + t.titulo));
      text.appendChild(el('p', 'font-label-sm text-label-sm text-on-surface-variant', (PRIORITY[t.prioridad] || 'Sin prioridad') + ' · ' + date(t.creadoEn)));
      link.append(text, badge(t.estatusId, rol === 'SOLICITANTE' ? t.etiquetaSolicitante : t.estatus));
      item.appendChild(link);
      list.appendChild(item);
    });
    document.getElementById('vacio').classList.toggle('hidden', d.recientes.length > 0);
    document.getElementById('contenido').classList.remove('hidden');
  }

  TH.dashboard.get().then(render).catch((e) => {
    const box = document.getElementById('error');
    box.textContent = e.message;
    box.classList.remove('hidden');
  });
  TH.ui.markActive();
})();
