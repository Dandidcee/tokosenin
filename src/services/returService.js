import api from '../lib/axios';

export const fetchRetur = async (cabangId = '') => {
  const url = cabangId ? `/retur?cabang_id=${cabangId}` : `/retur`;
  const response = await api.get(url);
  return response.data;
};

export const createRetur = async (returData) => {
  try {
    const response = await api.post(`/retur`, returData);
    return response.data;
  } catch (err) {
    throw new Error(err.response?.data?.error || 'Gagal memproses retur');
  }
};
