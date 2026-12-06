// Mi perfil: tus datos (solo lectura) y el cambio de contraseña. Cambiar el nombre o el correo no forma parte del alcance.
(function () {
  const { el } = TH.ui;
  const form = document.getElementById('formulario');
  const error = document.getElementById('error');
  const save = document.getElementById('guardar');

  function showError(message) {
    error.textContent = message;
    error.classList.remove('hidden');
  }

  // Los datos se piden al back (no se confía solo en lo guardado en el navegador)
  TH.auth.me().then((u) => {
    const list = document.getElementById('datos');
    [
      ['Nombre', [u.nombres, u.apellidoPaterno, u.apellidoMaterno].filter(Boolean).join(' ')],
      ['Número de usuario', u.numeroUsuario],
      ['Correo', u.email],
      ['Rol', TH.roleLabel(u.rol)],
    ].forEach(([label, value]) => {
      const row = el('div', 'flex justify-between gap-space-md');
      row.appendChild(el('dt', 'text-on-surface-variant', label));
      row.appendChild(el('dd', 'text-on-surface text-right break-all', value));
      list.appendChild(row);
    });
  }).catch((e) => showError(e.message));

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    error.classList.add('hidden');
    const current = document.getElementById('actual').value;
    const next = document.getElementById('nueva').value;
    if (next !== document.getElementById('confirmar').value) {
      return showError('La contraseña nueva y su confirmación no coinciden.');
    }
    save.disabled = true;
    save.textContent = 'Guardando…';
    try {
      await TH.auth.changePassword(current, next);
      form.reset();
      TH.toast('Contraseña cambiada.');
    } catch (e) {
      showError(e.message);
    } finally {
      save.disabled = false;
      save.textContent = 'Cambiar contraseña';
    }
  });

  TH.ui.markActive();
})();
