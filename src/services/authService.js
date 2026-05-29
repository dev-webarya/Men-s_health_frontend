import { authApi } from '../apis/backendEndpoints';

export const login = async (email, password, role = 'patient') => {
  return authApi.login({ email, password, role });
};

export const register = async (userData) => {
  return userData.role === 'doctor'
    ? authApi.registerDoctor(userData)
    : authApi.registerPatient({ ...userData, role: userData.role || 'patient' });
};

export const forgotPassword = async (email) => {
  return authApi.requestForgotPasswordOtp({ email });
};

export default { login, register, forgotPassword };
