// Replace with your Razorpay Key ID from the Razorpay Dashboard
// Set VITE_RAZORPAY_KEY_ID in your .env file for production
const RAZORPAY_KEY = import.meta.env.VITE_RAZORPAY_KEY_ID || 'rzp_test_YOUR_KEY_HERE';

function loadRazorpayScript() {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) { 
      resolve(true); 
      return; 
    }
    
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => {
      if (window.Razorpay) {
        resolve(true);
      } else {
        reject(new Error('Razorpay not available'));
      }
    };
    script.onerror = () => reject(new Error('Failed to load Razorpay script'));
    document.head.appendChild(script);
  });
}

/**
 * Opens the Razorpay checkout modal.
 * @param {object} options
 * @param {number}   options.amount      - Amount in INR (e.g. 599)
 * @param {string}   options.doctorName  - Doctor or clinic name
 * @param {string}   options.consultType - e.g. 'Audio', 'Video', 'Message', 'Chat', 'Clinic Visit'
 * @param {function} options.onSuccess   - Called with paymentId on success
 * @param {function} options.onDismiss   - Called when modal is closed without payment
 */
export async function openRazorpay({ amount, doctorName, consultType, onSuccess, onDismiss }) {
  try {
    // Check if using placeholder key (demo mode)
    const isPlaceholder = RAZORPAY_KEY.includes('YOUR_KEY') || RAZORPAY_KEY === 'rzp_test_YOUR_KEY_HERE';
    
    if (isPlaceholder) {
      // Force demo mode
      const confirmed = window.confirm(
        `🔐 Demo Mode\n\nSimulate payment of ₹${amount} for ${consultType} with ${doctorName}?\n\nTo enable live Razorpay:\n1. Get API key from https://dashboard.razorpay.com/app/keys\n2. Add to .env: VITE_RAZORPAY_KEY_ID=your_key\n3. Restart dev server`
      );
      if (confirmed) {
        onSuccess?.('demo_' + Date.now());
      } else {
        onDismiss?.();
      }
      return;
    }

    // Try to load real Razorpay
    const loaded = await loadRazorpayScript();

    if (!loaded || !window.Razorpay) {
      throw new Error('Razorpay script failed to load');
    }

    const options = {
      key: RAZORPAY_KEY,
      amount: amount * 100, // paise
      currency: 'INR',
      name: "Men's Health Platform",
      description: `${consultType} Consultation — ${doctorName}`,
      image: '/favicon.svg',
      handler: (response) => {
        if (response.razorpay_payment_id) {
          console.log('Payment successful:', response.razorpay_payment_id);
          onSuccess?.(response.razorpay_payment_id);
        } else {
          onDismiss?.();
        }
      },
      prefill: { 
        name: '', 
        email: '', 
        contact: '' 
      },
      notes: { 
        consultType, 
        doctorName,
        timestamp: new Date().toISOString()
      },
      theme: { 
        color: '#00b8a7' 
      },
      modal: { 
        ondismiss: () => {
          console.log('Razorpay modal closed');
          onDismiss?.();
        }
      },
    };

    const rzp = new window.Razorpay(options);
    rzp.on('payment.failed', (response) => {
      console.error('Razorpay payment failed:', response);
      onDismiss?.();
    });
    rzp.open();
  } catch (error) {
    console.error('Razorpay initialization error:', error.message);
    // Fallback to demo mode on error
    const confirmed = window.confirm(
      `⚠️ Payment Setup Issue\n\nDemo Mode: Simulate payment of ₹${amount}?\n\nError: ${error.message}\n\nFor live payments, add Razorpay key to .env`
    );
    if (confirmed) {
      onSuccess?.('demo_' + Date.now());
    } else {
      onDismiss?.();
    }
  }
}
