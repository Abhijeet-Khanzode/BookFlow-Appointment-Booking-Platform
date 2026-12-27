import client from "./client";

export const businessApi = {
  create: (payload) => client.post("/business", payload),
  getMine: () => client.get("/business/me"),
  update: (payload) => client.patch("/business/me", payload),
};

export const staffApi = {
  list: () => client.get("/staff"),
  create: (payload) => client.post("/staff", payload),
  update: (id, payload) => client.patch(`/staff/${id}`, payload),
  remove: (id) => client.delete(`/staff/${id}`),
};

export const serviceApi = {
  list: () => client.get("/services"),
  create: (payload) => client.post("/services", payload),
  update: (id, payload) => client.patch(`/services/${id}`, payload),
  remove: (id) => client.delete(`/services/${id}`),
};

export const customerApi = {
  list: (search) => client.get("/customers", { params: search ? { search } : {} }),
  create: (payload) => client.post("/customers", payload),
  update: (id, payload) => client.patch(`/customers/${id}`, payload),
  remove: (id) => client.delete(`/customers/${id}`),
  history: (id) => client.get(`/customers/${id}/history`),
};

export const appointmentApi = {
  list: (params) => client.get("/appointments", { params }),
  create: (payload) => client.post("/appointments", payload),
  reschedule: (id, payload) => client.post(`/appointments/${id}/reschedule`, payload),
  cancel: (id, payload) => client.post(`/appointments/${id}/cancel`, payload),
  updateStatus: (id, payload) => client.patch(`/appointments/${id}/status`, payload),
};

export const dashboardApi = {
  get: () => client.get("/dashboard"),
};

export const authApi = {
  changePassword: (payload) => client.post("/auth/change-password", payload),
};

export const customerPortalApi = {
  listBusinesses: () => client.get("/customer-portal/businesses"),
  getBusinessDetails: (id) => client.get(`/customer-portal/businesses/${id}`),
  getAvailableSlots: (id, params) => client.get(`/customer-portal/businesses/${id}/available-slots`, { params }),
  getMyAppointments: () => client.get("/customer-portal/appointments"),
  bookAppointment: (payload) => client.post("/customer-portal/appointments", payload),
  cancelAppointment: (id, reason) => client.post(`/customer-portal/appointments/${id}/cancel`, { reason }),
};

export const queueApi = {
  checkIn: (appointmentId) => client.post(`/queue/check-in/${appointmentId}`),
  callNext: (staffId = null) => client.post("/queue/call-next", staffId ? { staff_id: staffId } : {}),
  startServing: (appointmentId) => client.post(`/queue/${appointmentId}/start`),
  completeServing: (appointmentId) => client.post(`/queue/${appointmentId}/complete`),
  skipToken: (appointmentId) => client.post(`/queue/${appointmentId}/skip`),
  updateStaffStatus: (staffId, payload) => client.patch(`/queue/staff/${staffId}/status`, payload),
  getLiveQueue: () => client.get("/queue/live"),
  getMyPosition: (appointmentId) => client.get(`/queue/my-position/${appointmentId}`),
  setNotificationPreference: (customerId, businessId, wantsNotification) =>
    client.post(`/queue/notifications/${customerId}?business_id=${businessId}`, { wants_notification: wantsNotification }),
};
