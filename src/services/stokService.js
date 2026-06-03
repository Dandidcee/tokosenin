import api from "../lib/axios";

const ENDPOINT_OPNAMES = "/stock/opnames";
const ENDPOINT_MUTATIONS = "/stock/mutations";

// ==========================================
// STOCK OPNAMES
// ==========================================

export async function fetchOpnames(cabangId) {
  try {
    const params = new URLSearchParams();
    if (cabangId) params.append("cabang_id", cabangId);
    const response = await api.get(`${ENDPOINT_OPNAMES}?${params.toString()}`);
    return response.data || [];
  } catch (err) {
    throw new Error(err.response?.data?.message || err.message);
  }
}

export async function addOpname(payload) {
  try {
    const response = await api.post(ENDPOINT_OPNAMES, payload);
    return response.data;
  } catch (err) {
    throw new Error(err.response?.data?.message || err.message);
  }
}

export async function getOpnameDetail(id) {
  try {
    const response = await api.get(`${ENDPOINT_OPNAMES}/${id}`);
    return response.data;
  } catch (err) {
    throw new Error(err.response?.data?.message || err.message);
  }
}

export async function finalizeOpname(id) {
  try {
    const response = await api.post(`${ENDPOINT_OPNAMES}/${id}/finalize`);
    return response.data;
  } catch (err) {
    throw new Error(err.response?.data?.message || err.message);
  }
}

export async function deleteOpname(id) {
  try {
    const response = await api.delete(`${ENDPOINT_OPNAMES}/${id}`);
    return response.data;
  } catch (err) {
    throw new Error(err.response?.data?.message || err.message);
  }
}

// ==========================================
// STOCK MUTATIONS
// ==========================================

export async function fetchMutations(cabangId, productId) {
  try {
    const params = new URLSearchParams();
    if (cabangId) params.append("cabang_id", cabangId);
    if (productId) params.append("product_id", productId);
    const response = await api.get(`${ENDPOINT_MUTATIONS}?${params.toString()}`);
    return response.data || [];
  } catch (err) {
    throw new Error(err.response?.data?.message || err.message);
  }
}

export async function addManualMutation(payload) {
  try {
    const response = await api.post(`${ENDPOINT_MUTATIONS}/manual`, payload);
    return response.data;
  } catch (err) {
    throw new Error(err.response?.data?.message || err.message);
  }
}
