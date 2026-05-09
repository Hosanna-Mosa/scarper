import apiClient from './apiClient';

export const authApi = {
  login: (credentials) => apiClient.post('/auth/login', credentials),
  createUser: (userData) => apiClient.post('/auth/create-user', userData),
  updatePassword: (data) => apiClient.post('/auth/update-password', data),
};

export const scraperApi = {
  // Google Maps Scraper
  startGoogleMaps: (data) => apiClient.post('/googlemaps/scrape', data),
  getGoogleStatus: (jobId) => apiClient.get(`/googlemaps/status/${jobId}`),
  getGoogleResults: (jobId) => apiClient.get(`/googlemaps/results/${jobId}`),
  
  // JustDial Scraper
  startJustDial: (data) => apiClient.post('/justdial/scrape', data),
  getJustDialStatus: (jobId) => apiClient.get(`/justdial/status/${jobId}`),
  getJustDialResults: (jobId) => apiClient.get(`/justdial/results/${jobId}`),

  // History & Universal
  getHistory: () => apiClient.get('/scraper/history/jobs'),
  deleteJob: (jobId) => apiClient.delete(`/scraper/history/jobs/${jobId}`),
};

export const leadsApi = {
  getLeads: (params) => apiClient.get('/scraper/history/leads', { params }),
  exportLeads: (params) => apiClient.get('/scraper/history/leads/export', { params, responseType: 'blob' }),
  getLeadDetails: (id) => apiClient.get(`/scraper/history/leads/${id}`),
  updateLead: (id, data) => apiClient.put(`/scraper/history/leads/${id}`, data),
  deleteLead: (id) => apiClient.delete(`/scraper/history/leads/${id}`),
  
  // CRM & Assignment
  getAgents: () => apiClient.get('/scraper/agents'),
  assignLeads: (data) => apiClient.post('/scraper/assign', data),
  updateWork: (id, data) => apiClient.put(`/scraper/leads/${id}/work`, data),
  getMyReminders: () => apiClient.get('/scraper/my-reminders'),
  markRemindersSeen: () => apiClient.post('/scraper/mark-reminders-seen'),
  getLeadStats: () => apiClient.get('/scraper/lead-stats'),
  getAgentBatches: (agentId) => apiClient.get(`/scraper/agent-batches/${agentId}`),
};

export const apiKeyApi = {
  addKey: (data) => apiClient.post('/apikeys', data),
  getKeys: () => apiClient.get('/apikeys'),
};
