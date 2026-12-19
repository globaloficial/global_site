const API_URL = "/api";

class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function apiRequest(path, { method = "GET", body } = {}) {
  let response;
  const arquivo = body instanceof FormData;

  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      credentials: "include",
      headers: body && !arquivo ? { "Content-Type": "application/json" } : undefined,
      body: arquivo ? body : JSON.stringify(body)
    });
  } catch {
    throw new ApiError(0, "Não foi possível falar com o servidor. Tente novamente em instantes.");
  }

  if (response.status === 401 && Session.user) {
    Session.user = null;
    showLogin();
    $("#login-error").textContent = "Sua sessão expirou. Entre de novo.";
  }

  const data = await response.json().catch(() => null);
  if (!data || typeof data !== "object") throw new ApiError(response.status, "O servidor não respondeu como esperado. Tente novamente.");
  if (!response.ok) throw new ApiError(response.status, data.erro || "Algo deu errado.");
  return data;
}

const Session = {
  user: null,

  async load() {
    try {
      const data = await apiRequest("/dash/eu");
      this.user = data.logado ? data.usuario : null;
    } catch (error) {
      document.getElementById("login-error").textContent = error.message;
      this.user = null;
    }
    return this.user;
  },

  loginUrl(provider) {
    return `${API_URL}/auth/${provider}?retorno=dash`;
  },

  async logout() {
    await apiRequest("/dash/sair", { method: "POST", body: {} });
    this.user = null;
  }
};
