// Nuevo folio: el solicitante escribe asunto, categoría y descripción. La prioridad NO la elige él (TIC-05):
// el sistema la asigna y el Liberador puede ajustarla después.
(function () {
  const form = document.getElementById('formulario');
  const title = document.getElementById('titulo');
  const description = document.getElementById('descripcion');
  const category = document.getElementById('categoria');
  const error = document.getElementById('error');
  const submit = document.getElementById('enviar');

  const counter = (input, label) => {
    const out = document.getElementById(label);
    const update = () => (out.textContent = input.value.length + ' / ' + input.maxLength);
    input.addEventListener('input', update);
    update();
  };
  counter(title, 'titulo-cuenta');
  counter(description, 'descripcion-cuenta');

  TH.categories.list().then((list) => {
    category.textContent = '';
    const placeholder = TH.ui.el('option', '', 'Elige una categoría');
    placeholder.value = '';
    category.appendChild(placeholder);
    list.forEach((c) => {
      const option = TH.ui.el('option', '', c.nombre);
      option.value = c.id;
      category.appendChild(option);
    });
  }).catch((e) => showError(e.message));

  // Los archivos se guardan aquí hasta crear el folio; después se suben uno por uno
  const MAX_FILES = 5;
  const MAX_BYTES = 5 * 1024 * 1024;
  const ALLOWED = ['image/jpeg', 'image/png', 'application/pdf'];
  const picker = document.getElementById('archivos');
  const fileList = document.getElementById('lista-archivos');
  const fileError = document.getElementById('archivos-error');
  const files = [];

  function renderFiles() {
    fileList.textContent = '';
    files.forEach((file, index) => {
      const item = TH.ui.el('li', 'flex items-center gap-space-md rounded-lg bg-surface-container-low px-space-md py-space-sm');
      item.appendChild(TH.ui.el('span', 'min-w-0 flex-1 truncate font-body-md text-body-md text-on-surface', file.name));
      const remove = TH.ui.el('button', 'font-label-md text-label-md text-error hover:underline', 'Quitar');
      remove.type = 'button';
      remove.addEventListener('click', () => {
        files.splice(index, 1);
        renderFiles();
      });
      item.appendChild(remove);
      fileList.appendChild(item);
    });
  }

  document.getElementById('adjuntar').addEventListener('click', () => picker.click());
  picker.addEventListener('change', () => {
    let problem = '';
    Array.from(picker.files).forEach((file) => {
      if (files.length >= MAX_FILES) problem = 'Solo puedes adjuntar ' + MAX_FILES + ' archivos.';
      else if (file.size > MAX_BYTES) problem = file.name + ' pesa más de 5 MB.';
      else if (file.type && !ALLOWED.includes(file.type)) problem = file.name + ' no es una imagen JPG o PNG ni un PDF.';
      else files.push(file);
    });
    picker.value = ''; // permite volver a elegir el mismo archivo
    fileError.textContent = problem;
    fileError.classList.toggle('hidden', !problem);
    renderFiles();
  });

  function showError(message) {
    error.textContent = message;
    error.classList.remove('hidden');
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    error.classList.add('hidden');
    // El back vuelve a validar todo; esto solo evita mandar espacios en blanco por descuido
    if (!title.value.trim() || !description.value.trim()) {
      showError('Escribe el asunto y la descripción.');
      return;
    }
    submit.disabled = true;
    submit.textContent = 'Creando…';
    try {
      const created = await TH.tickets.create({
        titulo: title.value.trim(),
        descripcion: description.value.trim(),
        idCategoria: Number(category.value),
      });
      // El folio ya existe: si un archivo falla no se vuelve a crear, se avisa y se puede subir desde el detalle
      const failed = [];
      if (files.length) submit.textContent = 'Subiendo archivos…';
      for (const file of files) {
        try {
          await TH.tickets.upload(created.id, file);
        } catch (e) {
          failed.push(file.name);
        }
      }
      const open = () => (location.href = 'ticket.html?id=' + created.id);
      if (!failed.length) return open();
      TH.toast('El folio se creó, pero no se pudo adjuntar: ' + failed.join(', '), 'error');
      setTimeout(open, 3500);
    } catch (e) {
      showError(e.message);
      submit.disabled = false;
      submit.textContent = 'Crear folio';
    }
  });

  TH.ui.markActive();
})();
