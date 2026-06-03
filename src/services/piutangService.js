import api from '../lib/axios';

export const fetchPiutang = async (cabangId = '') => {
  const url = cabangId ? `/piutang?cabang_id=${cabangId}` : `/piutang`;
  const response = await api.get(url);
  return response.data;
};

export const fetchAgingSummary = async (cabangId = '') => {
  const url = cabangId ? `/piutang/aging-summary?cabang_id=${cabangId}` : `/piutang/aging-summary`;
  const response = await api.get(url);
  return response.data;
};

export const payPiutang = async (piutangId, paymentData) => {
  try {
    const response = await api.post(`/piutang/${piutangId}/pay`, paymentData);
    return response.data;
  } catch (err) {
    throw new Error(err.response?.data?.error || 'Gagal menyimpan pembayaran');
  }
};
