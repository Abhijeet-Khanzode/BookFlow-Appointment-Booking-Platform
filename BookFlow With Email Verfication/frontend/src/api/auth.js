import client from "./client";

export const authApi = {
  sendOtp: (email) => client.post("/auth/send-otp", { email }),
  verifyOtp: (email, otpCode) => client.post("/auth/verify-otp", { email, otp_code: otpCode }),
  register: (payload) => client.post("/auth/register", payload),
  login: (payload) => client.post("/auth/login", payload),
  me: () => client.get("/auth/me"),
  changePassword: (payload) => client.post("/auth/change-password", payload),
};
