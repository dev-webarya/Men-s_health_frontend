const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/api\/?$/, '');
const API_V1_URL = `${API_BASE_URL}/api/v1`;

function getStoredUser() {
  try {
    const session = JSON.parse(localStorage.getItem('mh_session') || 'null');
    return session?.user || JSON.parse(localStorage.getItem('user') || 'null');
  } catch {
    return null;
  }
}

async function getBackendAccessToken() {
  const currentToken = localStorage.getItem('access_token');
  if (currentToken && !currentToken.startsWith('mock_')) return currentToken;

  const user = getStoredUser();
  throw new Error(
    user?.email
      ? 'Backend login token missing. Please login with backend credentials before creating a payment order.'
      : 'Please login before creating a payment order.'
  );
}

export async function createRazorpayOrder({
  amount,
  consultationType,
  consultationId,
  doctorId,
  doctorName,
  notes = {},
}) {
  const token = await getBackendAccessToken();
  const response = await fetch(`${API_V1_URL}/payments/razorpay/order`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      amount,
      consultation_type: consultationType,
      consultation_id: consultationId,
      doctor_id: doctorId === undefined || doctorId === null ? '' : String(doctorId),
      doctor_name: doctorName,
      notes,
    }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.detail || 'Unable to create Razorpay order.');
  }
  return data;
}
