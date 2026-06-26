import api from '@/utils/api';

export interface RegisterVendorDto {
  companyName: string;
  name: string;
  companySize: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  captchaToken?: string;
}

export interface LoginDto {
  email: string;
  password: string;
  captchaToken?: string;
  portal?: string;
}

export interface ForgotPasswordDto {
  email: string;
}

export interface ResetPasswordDto {
  token: string;
  newPassword: string;
  confirmPassword: string;
}

export interface VerifyOtpDto {
  email: string;
  otp: string;
}

export interface ResendOtpResponse {
  message: string;
}

export const authService = {
  registerVendor: async (data: RegisterVendorDto) => {
    return api.post('/auth/register-vendor', data);
  },

  verifyOtp: async (data: VerifyOtpDto) => {
    return api.post('/auth/verify-otp', data);
  },

  resendRegistrationOtp: async (email: string): Promise<ResendOtpResponse> => {
    return api.post('/auth/resend-otp', {
      email: email.trim().toLowerCase(),
    });
  },

  login: async (data: LoginDto) => {
    return api.post('/auth/login', { ...data, portal: data.portal ?? 'vendor' });
  },

  forgotPassword: async (data: ForgotPasswordDto) => {
    return api.post('/auth/forgot-password', { ...data, portal: 'vendor' });
  },

  resetPassword: async (data: ResetPasswordDto) => {
    return api.post('/auth/reset-password', data);
  },
};
