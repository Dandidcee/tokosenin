const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const getHeaders = () => {
  const headers = { 'Content-Type': 'application/json' };
  const storedKasir = localStorage.getItem("kasir_aktif");
  if (storedKasir) {
    try {
      const kasir = JSON.parse(storedKasir);
      if (kasir.token) {
        headers.Authorization = `Bearer ${kasir.token}`;
      } else if (kasir.session?.access_token) {
        headers.Authorization = `Bearer ${kasir.session.access_token}`;
      }
    } catch (e) {}
  }
  return headers;
};

const handleResponse = async (response, requestData) => {
  if (response.status === 401) {
    if (requestData && !requestData.isRetry && requestData.url !== '/auth/refresh') {
      const storedKasir = localStorage.getItem("kasir_aktif");
      if (storedKasir) {
        try {
          const kasir = JSON.parse(storedKasir);
          if (kasir.refresh_token) {
            const refreshRes = await fetch(`${baseURL}/auth/refresh`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ refresh_token: kasir.refresh_token })
            });
            if (refreshRes.ok) {
              const data = await refreshRes.json();
              kasir.token = data.token;
              if (data.refresh_token) kasir.refresh_token = data.refresh_token;
              if (data.user) kasir.user = data.user;
              localStorage.setItem("kasir_aktif", JSON.stringify(kasir));

              // Retry original request with new token
              const headers = { ...getHeaders(), ...(requestData.config.headers || {}) };
              const retryResponse = await fetch(`${baseURL}${requestData.url}`, {
                method: requestData.method,
                headers,
                body: requestData.body ? JSON.stringify(requestData.body) : undefined,
              });
              return handleResponse(retryResponse, { ...requestData, isRetry: true });
            }
          }
        } catch (e) {
          console.error("Token refresh failed", e);
        }
      }
    }

    localStorage.removeItem('kasir_aktif');
    if (window.location.pathname !== '/login') {
      window.location.href = '/login';
    }
    const errorData = await response.text();
    throw { response: { status: 401, data: errorData } };
  }
  
  const text = await response.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch(e) {
    data = text;
  }

  if (!response.ok) {
    throw { response: { status: response.status, data } };
  }

  return { data, status: response.status, statusText: response.statusText };
};

const api = {
  get: async (url, config = {}) => {
    const headers = { ...getHeaders(), ...(config.headers || {}) };
    const response = await fetch(`${baseURL}${url}`, {
      method: 'GET',
      headers,
    });
    return handleResponse(response, { url, method: 'GET', config });
  },
  post: async (url, body, config = {}) => {
    const headers = { ...getHeaders(), ...(config.headers || {}) };
    const response = await fetch(`${baseURL}${url}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });
    return handleResponse(response, { url, method: 'POST', body, config });
  },
  put: async (url, body, config = {}) => {
    const headers = { ...getHeaders(), ...(config.headers || {}) };
    const response = await fetch(`${baseURL}${url}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(body),
    });
    return handleResponse(response, { url, method: 'PUT', body, config });
  },
  delete: async (url, config = {}) => {
    const headers = { ...getHeaders(), ...(config.headers || {}) };
    const response = await fetch(`${baseURL}${url}`, {
      method: 'DELETE',
      headers,
    });
    return handleResponse(response, { url, method: 'DELETE', config });
  }
};

export default api;
