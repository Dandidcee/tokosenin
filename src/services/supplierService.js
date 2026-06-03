import api from "../lib/axios";

const ENDPOINT_SUPPLIERS = "/suppliers";

// ==========================================
// SUPPLIERS CRUD
// ==========================================

export async function fetchSuppliers() {
  try {
    const response = await api.get(ENDPOINT_SUPPLIERS);
    return response.data || [];
  } catch (err) {
    throw new Error(err.response?.data?.message || err.message);
  }
}

export async function addSupplier(payload) {
  try {
    const response = await api.post(ENDPOINT_SUPPLIERS, payload);
    return response.data;
  } catch (err) {
    throw new Error(err.response?.data?.message || err.message);
  }
}

export async function updateSupplier(id, payload) {
  try {
    const response = await api.put(`${ENDPOINT_SUPPLIERS}/${id}`, payload);
    return response.data;
  } catch (err) {
    throw new Error(err.response?.data?.message || err.message);
  }
}

export async function deleteSupplier(id) {
  try {
    const response = await api.delete(`${ENDPOINT_SUPPLIERS}/${id}`);
    return response.data;
  } catch (err) {
    throw new Error(err.response?.data?.message || err.message);
  }
}

// ==========================================
// PAYABLES (HUTANG) CRUD
// ==========================================

export async function fetchPayables() {
  try {
    const response = await api.get(`${ENDPOINT_SUPPLIERS}/payables`);
    return response.data || [];
  } catch (err) {
    throw new Error(err.response?.data?.message || err.message);
  }
}

export async function addPayable(payload) {
  try {
    const response = await api.post(`${ENDPOINT_SUPPLIERS}/payables`, payload);
    return response.data;
  } catch (err) {
    throw new Error(err.response?.data?.message || err.message);
  }
}

export async function updatePayable(id, payload) {
  try {
    const response = await api.put(`${ENDPOINT_SUPPLIERS}/payables/${id}`, payload);
    return response.data;
  } catch (err) {
    throw new Error(err.response?.data?.message || err.message);
  }
}

export async function deletePayable(id) {
  try {
    const response = await api.delete(`${ENDPOINT_SUPPLIERS}/payables/${id}`);
    return response.data;
  } catch (err) {
    throw new Error(err.response?.data?.message || err.message);
  }
}

// ==========================================
// PAYABLE PAYMENTS (PEMBAYARAN HUTANG)
// ==========================================

export async function fetchPayablePayments(payableId) {
  try {
    const response = await api.get(`${ENDPOINT_SUPPLIERS}/payables/${payableId}/payments`);
    return response.data || [];
  } catch (err) {
    throw new Error(err.response?.data?.message || err.message);
  }
}

export async function addPayablePayment(payableId, payload) {
  try {
    const response = await api.post(`${ENDPOINT_SUPPLIERS}/payables/${payableId}/payments`, payload);
    return response.data;
  } catch (err) {
    throw new Error(err.response?.data?.message || err.message);
  }
}

export async function deletePayablePayment(paymentId) {
  try {
    const response = await api.delete(`${ENDPOINT_SUPPLIERS}/payments/${paymentId}`);
    return response.data;
  } catch (err) {
    throw new Error(err.response?.data?.message || err.message);
  }
}
