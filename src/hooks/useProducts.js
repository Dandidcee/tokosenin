import { useState, useEffect } from "react";
import { fetchProducts } from "../services/productService";

export default function useProducts(cabangId, isAdmin = false, tipe = null) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    fetchProducts(cabangId, isAdmin, tipe)
      .then((data) => {
        if (!ignore) setProducts(data);
      })
      .catch((err) => {
        if (!ignore) setError(err.message);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
      
    return () => { ignore = true; };
  }, [cabangId, isAdmin, tipe]);

  return { products, loading, error, refetch: () => {
    setLoading(true);
    fetchProducts(cabangId, isAdmin, tipe).then(setProducts).catch(err => setError(err.message)).finally(() => setLoading(false));
  } };
}
