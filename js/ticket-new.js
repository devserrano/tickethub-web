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
      location.href = 'ticket.html?id=' + created.id;
    } catch (e) {
      showError(e.message);
      submit.disabled = false;
      submit.textContent = 'Crear folio';
    }
  });

  TH.ui.markActive();
})();
