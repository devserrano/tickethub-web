(function () {
  const TH = (window.TH = window.TH || {});
  const BASE_URL = (window.TH_CONFIG && window.TH_CONFIG.API_URL) || 'http://localhost:8080';

  function messageFrom(status, problem) {
    if (status === 0) return 'No se pudo conectar con el servidor. Inténtalo de nuevo en unos momentos.';
    if (problem && problem.errors) return Object.values(problem.errors).join(' ');
    if (problem && problem.detail) return problem.detail;
    return 'Ocurrió un error inesperado (' + status + ').';
  }

  class ApiError extends Error {
    constructor(status, problem) {
      super(messageFrom(status, problem));
      this.status = status;
      this.problem = problem;
    }
  }
  TH.ApiError = ApiError;

  TH.api = async function (path, { method = 'GET', body, auth = true, blob = false } = {}) {
    const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
    const headers = isForm ? {} : { 'Content-Type': 'application/json' };
    const session = TH.session && TH.session.get();
    if (auth && session) headers.Authorization = 'Bearer ' + session.token;

    let response;
    try {
      response = await fetch(BASE_URL + path, {
        method,
        headers,
        body: body === undefined ? undefined : (isForm ? body : JSON.stringify(body)),
      });
    } catch (e) {
      throw new ApiError(0, null);
    }

    if (blob && response.ok) return response.blob();

    const data = response.status === 204 ? null : await response.json().catch(() => null);

    if (!response.ok) {
      if (response.status === 401 && auth && session) {
        TH.session.clear();
        location.href = 'login.html';
      }
      throw new ApiError(response.status, data);
    }
    return data;
  };

  TH.auth = {
    login: (email, password) =>
      TH.api('/auth/login', { method: 'POST', body: { email, password }, auth: false }),
    register: (nombres, apellidoPaterno, apellidoMaterno, email, password) =>
      TH.api('/auth/register', { method: 'POST', body: { nombres, apellidoPaterno, apellidoMaterno, email, password }, auth: false }),
    me: () => TH.api('/users/me'),
    changePassword: (currentPassword, newPassword) =>
      TH.api('/users/me/password', { method: 'POST', body: { currentPassword, newPassword } }),
    forgotPassword: (email) => TH.api('/auth/forgot-password', { method: 'POST', body: { email }, auth: false }),
    resetPassword: (token, newPassword) =>
      TH.api('/auth/reset-password', { method: 'POST', body: { token, newPassword }, auth: false }),
  };

  // llamadas de folios
  TH.tickets = {
    list: (scope, page = 0, size = 10) => TH.api('/tickets?scope=' + scope + '&page=' + page + '&size=' + size),
    get: (id) => TH.api('/tickets/' + encodeURIComponent(id)),
    create: (body) => TH.api('/tickets', { method: 'POST', body }),
    act: (id, body) => TH.api('/tickets/' + encodeURIComponent(id) + '/actions', { method: 'POST', body }),
    upload: (id, file) => {
      const form = new FormData();
      form.append('file', file);
      return TH.api('/tickets/' + encodeURIComponent(id) + '/attachments', { method: 'POST', body: form });
    },
    download: (id, attachmentId) =>
      TH.api('/tickets/' + encodeURIComponent(id) + '/attachments/' + encodeURIComponent(attachmentId), { blob: true }),
  };
  TH.users = {
    agents: (excluding) => TH.api('/users/agents?excluding=' + encodeURIComponent(excluding)),
  };
  TH.dashboard = {
    get: () => TH.api('/dashboard'),
  };
  TH.reports = {
    tickets: () => TH.api('/reports/tickets', { blob: true }),
  };
  TH.categories = {
    list: () => TH.api('/categories'),
  };
})();
