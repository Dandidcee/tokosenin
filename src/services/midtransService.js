import api from "../lib/axios";

// ============================================
// CREATE SNAP TOKEN (via Backend API)
// ============================================
export async function createSnapToken(transactionData) {
  try {
    const {
      order_id,
      gross_amount,
      customer_details,
      item_details,
      enabled_payments = ["qris", "bank_transfer"],
    } = transactionData;

    if (!order_id || !gross_amount) {
      throw new Error("order_id and gross_amount are required");
    }

    const requestBody = {
      order_id,
      gross_amount: Math.round(gross_amount),
      customer_details: customer_details || {
        first_name: "Customer",
        email: "customer@example.com",
        phone: "08123456789",
      },
      item_details: item_details || [
        {
          id: "item-1",
          price: Math.round(gross_amount),
          quantity: 1,
          name: "Transaction",
        },
      ],
      enabled_payments,
    };

    const response = await api.post("/midtrans/token", requestBody);

    return {
      success: true,
      token: response.data.token,
      redirect_url: response.data.redirect_url,
      order_id: response.data.order_id,
    };
  } catch (error) {
    console.error("Midtrans createSnapToken error:", error);
    return {
      success: false,
      error: error.response?.data?.message || error.message,
    };
  }
}

// ============================================
// CANCEL TRANSACTION
// ============================================
export async function cancelTransaction(order_id) {
  try {
    if (!order_id) {
      throw new Error("order_id is required");
    }

    const response = await api.post("/midtrans/cancel", { order_id });

    return {
      success: true,
      message: response.data.message || "Transaction cancelled",
    };
  } catch (error) {
    console.error("Midtrans cancelTransaction error:", error);
    // Jika error 404 atau 412, transaksi sudah tidak aktif, anggap sukses
    if (error.response?.data?.details?.status_code === '404' || error.response?.data?.details?.status_code === '412') {
      return {
        success: true,
        message: "Transaction already inactive",
      };
    }
    return {
      success: false,
      error: error.response?.data?.message || error.message,
    };
  }
}

export async function getTransactionStatus(order_id) {
  return {
    success: true,
    message: "Use webhook for real-time status updates",
  };
}

export async function handleMidtransNotification(notificationData) {
  return {
    success: true,
    message: "Webhook handled by Backend API",
  };
}

// ============================================
// LOAD SNAP SCRIPT
// ============================================
export async function loadSnapScript() {
  if (window.snap) {
    return window.snap;
  }

  let IS_PROD = import.meta.env.VITE_MIDTRANS_IS_PRODUCTION === "true" || false;
  
  try {
    const response = await api.get('/midtrans/config');
    if (response.data && response.data.is_production !== undefined) {
      IS_PROD = response.data.is_production;
    }
  } catch (err) {
    console.warn("Gagal membaca status production dari backend, fallback ke env", err);
  }

  const CLIENT_KEY = import.meta.env.VITE_MIDTRANS_CLIENT_KEY || "";

  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = IS_PROD
      ? "https://app.midtrans.com/snap/snap.js"
      : "https://app.sandbox.midtrans.com/snap/snap.js";
    script.setAttribute("data-client-key", CLIENT_KEY);
    script.onload = () => resolve(window.snap);
    script.onerror = () => reject(new Error("Failed to load Snap script"));
    document.body.appendChild(script);
  });
}

// ============================================
// OPEN SNAP PAYMENT
// ============================================
export async function openSnapPayment(snapToken, callbacks = {}) {
  try {
    const snap = await loadSnapScript();

    snap.pay(snapToken, {
      onSuccess: (result) => {
        console.log("Payment success:", result);
        if (callbacks.onSuccess) callbacks.onSuccess(result);
      },
      onPending: (result) => {
        console.log("Payment pending:", result);
        if (callbacks.onPending) callbacks.onPending(result);
      },
      onError: (result) => {
        console.error("Payment error:", result);
        if (callbacks.onError) callbacks.onError(result);
      },
      onClose: () => {
        console.log("Payment popup closed");
        if (callbacks.onClose) callbacks.onClose();
      },
    });
  } catch (error) {
    console.error("openSnapPayment error:", error);
    throw error;
  }
}

export function getMidtransClientKey() {
  return import.meta.env.VITE_MIDTRANS_CLIENT_KEY || "";
}

export function isProductionMode() {
  return import.meta.env.VITE_MIDTRANS_IS_PRODUCTION === "true";
}
