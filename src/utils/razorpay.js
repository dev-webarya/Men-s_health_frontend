import { paymentApi } from '../apis/backendEndpoints';

const RAZORPAY_SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';

function loadRazorpayScript() {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const existingScript = document.querySelector(`script[src="${RAZORPAY_SCRIPT_URL}"]`);
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve(Boolean(window.Razorpay)), { once: true });
      existingScript.addEventListener('error', () => reject(new Error('Payment gateway failed to load. Please refresh the page.')), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = RAZORPAY_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => reject(new Error('Payment gateway failed to load. Please refresh the page.'));
    document.body.appendChild(script);
  });
}

export async function openRazorpay({
  amount,
  doctorName,
  consultType,
  consultationId,
  doctorId,
  customerName,
  customerEmail,
  customerPhone,
  onSuccess,
  onDismiss,
  onError,
}) {
  try {
    const amountInRupees = Number.parseInt(amount, 10);
    if (!Number.isFinite(amountInRupees) || amountInRupees < 1) {
      throw new Error('Payment amount is not valid.');
    }

    const [loaded, order] = await Promise.all([
      loadRazorpayScript(),
      paymentApi.createRazorpayOrder({
        amount: amountInRupees,
        currency: 'INR',
        consultation_type: consultType,
        consultation_id: consultationId,
        doctor_id: doctorId === undefined || doctorId === null ? '' : String(doctorId),
        doctor_name: doctorName,
      }),
    ]);
    if (!loaded || typeof window.Razorpay === 'undefined') throw new Error('Payment gateway not loaded. Please refresh the page.');
    if (!order?.key_id || !order?.order_id) throw new Error('Unable to create Razorpay order. Please try again.');

    const options = {
      key: order.key_id,
      order_id: order.order_id,
      amount: order.amount,
      currency: order.currency || 'INR',
      name: 'MensHealth',
      description: `${consultType} Consultation - ${doctorName || 'Doctor'}`,
      prefill: {
        name: customerName || 'Patient',
        email: customerEmail || 'patient@demo.com',
        contact: customerPhone || '8382998889',
      },
      notes: {
        consultationType: consultType,
        doctorName: doctorName || '',
        consultationId: consultationId || '',
        doctorId: doctorId === undefined || doctorId === null ? '' : String(doctorId),
        receipt: order.receipt || '',
      },
      theme: {
        color: '#00b8a7',
      },
      handler: (response) => onSuccess?.({
        paymentId: response.razorpay_payment_id,
        orderId: response.razorpay_order_id || order.order_id,
        signature: response.razorpay_signature || '',
        order,
      }),
      modal: {
        ondismiss: () => onDismiss?.(),
      },
    };

    const rzp = new window.Razorpay(options);
    rzp.on('payment.failed', (response) => {
      onError?.(new Error(response?.error?.description || 'Payment failed. Please try again.'));
    });
    rzp.open();
  } catch (error) {
    console.error('Razorpay initialization error:', error.message);
    onError?.(error);
    onDismiss?.();
  }
}
