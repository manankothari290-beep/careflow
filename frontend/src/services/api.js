const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

class ApiClient {
  constructor() {
    this.baseUrl = API_BASE;
  }

  getToken() {
    return localStorage.getItem('careflow_token');
  }

  setToken(token) {
    localStorage.setItem('careflow_token', token);
  }

  setRefreshToken(token) {
    localStorage.setItem('careflow_refresh_token', token);
  }

  clearTokens() {
    localStorage.removeItem('careflow_token');
    localStorage.removeItem('careflow_refresh_token');
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    const token = this.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(url, {
      ...options,
      headers,
    });

    const data = await response.json();

    if (!response.ok) {
      const error = new Error(data.error?.message || 'Something went wrong');
      error.code = data.error?.code || 'UNKNOWN';
      error.status = response.status;
      throw error;
    }

    return data;
  }

  // Auth
  async register(body) {
    const data = await this.request('/auth/register', { method: 'POST', body: JSON.stringify(body) });
    this.setToken(data.data.accessToken);
    this.setRefreshToken(data.data.refreshToken);
    return data.data;
  }

  async login(body) {
    const data = await this.request('/auth/login', { method: 'POST', body: JSON.stringify(body) });
    this.setToken(data.data.accessToken);
    this.setRefreshToken(data.data.refreshToken);
    return data.data;
  }

  async me() {
    const data = await this.request('/auth/me');
    return data.data;
  }

  logout() {
    this.clearTokens();
  }

  // Doctors
  async getDoctors(params = {}) {
    const query = new URLSearchParams(params).toString();
    const data = await this.request(`/doctors?${query}`);
    return data;
  }

  async getDoctor(id) {
    const data = await this.request(`/doctors/${id}`);
    return data.data;
  }

  async getDoctorAvailability(id, date) {
    const data = await this.request(`/doctors/${id}/availability?date=${date}`);
    return data.data;
  }

  async getSpecialties() {
    const data = await this.request('/doctors/specialties');
    return data.data;
  }

  // Appointments
  async holdSlot(body) {
    const data = await this.request('/appointments/hold', { method: 'POST', body: JSON.stringify(body) });
    return data.data;
  }

  async confirmAppointment(id) {
    const data = await this.request(`/appointments/${id}/confirm`, { method: 'POST' });
    return data.data;
  }

  async submitSymptoms(id, body) {
    const data = await this.request(`/appointments/${id}/symptoms`, { method: 'POST', body: JSON.stringify(body) });
    return data.data;
  }

  async getPreVisitSummary(id) {
    const data = await this.request(`/appointments/${id}/previsit-summary`);
    return data.data;
  }

  async submitConsultation(id, body) {
    const data = await this.request(`/appointments/${id}/consultation`, { method: 'POST', body: JSON.stringify(body) });
    return data.data;
  }

  async getPostVisitSummary(id) {
    const data = await this.request(`/appointments/${id}/postvisit-summary`);
    return data.data;
  }

  async getAppointments(params = {}) {
    const query = new URLSearchParams(params).toString();
    const data = await this.request(`/appointments?${query}`);
    return data;
  }

  async getAppointment(id) {
    const data = await this.request(`/appointments/${id}`);
    return data.data;
  }

  async getTodayAppointments() {
    const data = await this.request('/appointments/today');
    return data.data;
  }

  async cancelAppointment(id) {
    const data = await this.request(`/appointments/${id}/cancel`, { method: 'POST' });
    return data.data;
  }

  async rescheduleAppointment(id, body) {
    const data = await this.request(`/appointments/${id}/reschedule`, { method: 'PATCH', body: JSON.stringify(body) });
    return data.data;
  }

  // Calendar
  async connectCalendar() {
    const data = await this.request('/calendar/connect', { method: 'POST' });
    return data.data;
  }

  // Admin
  async getAdminDashboard() {
    const data = await this.request('/admin/dashboard');
    return data.data;
  }

  async getAdminDoctors(params = {}) {
    const query = new URLSearchParams(params).toString();
    const data = await this.request(`/admin/doctors?${query}`);
    return data;
  }

  async createDoctor(body) {
    const data = await this.request('/admin/doctors', { method: 'POST', body: JSON.stringify(body) });
    return data.data;
  }

  async updateDoctor(id, body) {
    const data = await this.request(`/admin/doctors/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
    return data.data;
  }

  async getDoctorLeaves(id) {
    const data = await this.request(`/admin/doctors/${id}/leaves`);
    return data.data;
  }

  async markDoctorLeave(id, body) {
    const data = await this.request(`/admin/doctors/${id}/leave`, { method: 'POST', body: JSON.stringify(body) });
    return data.data;
  }

  async getAdminAppointments(params = {}) {
    const query = new URLSearchParams(params).toString();
    const data = await this.request(`/admin/appointments?${query}`);
    return data;
  }
}

const api = new ApiClient();
export default api;
