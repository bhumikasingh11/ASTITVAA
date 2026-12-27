import api from "./api";

// Profile
export const getMyProfile = () => api.get("/api/profile/me").then((r) => r.data);
export const updateMyProfile = (payload) => api.put("/api/profile/me", payload).then((r) => r.data);
export const uploadProfilePhoto = (file) => {
  const formData = new FormData();
  formData.append("file", file);
  return api.post("/api/profile/photo", formData, { headers: { "Content-Type": "multipart/form-data" } }).then((r) => r.data);
};

// Skills
export const getMySkills = () => api.get("/api/skills/me").then((r) => r.data);
export const createSkill = (payload) => api.post("/api/skills", payload).then((r) => r.data);
export const updateSkill = (id, payload) => api.put(`/api/skills/${id}`, payload).then((r) => r.data);
export const deleteSkill = (id) => api.delete(`/api/skills/${id}`);

// Experience
export const getMyExperiences = () => api.get("/api/experiences/me").then((r) => r.data);
export const createExperience = (payload) => api.post("/api/experiences", payload).then((r) => r.data);
export const updateExperience = (id, payload) => api.put(`/api/experiences/${id}`, payload).then((r) => r.data);
export const deleteExperience = (id) => api.delete(`/api/experiences/${id}`);

// Story
export const getMyStory = () => api.get("/api/story/me").then((r) => r.data);
export const updateMyStory = (payload) => api.put("/api/story/me", payload).then((r) => r.data);

// ID
export const getMyId = () => api.get("/api/id/me").then((r) => r.data);
export const getPublicId = (publicId) => api.get(`/api/id/${publicId}`).then((r) => r.data);
export const downloadIdPdfUrl = (publicId) => `${api.defaults.baseURL}/api/id/${publicId}/pdf`;

// Explore
export const exploreWorkers = (params) => api.get("/api/explore", { params }).then((r) => r.data);
export const getPublicProfile = (publicId) => api.get(`/api/explore/${publicId}`).then((r) => r.data);

// Saathi (Voice-first + Multi-turn + Two-way Translation + Drafts)
export const analyzeSaathi = (payload) => api.post("/api/saathi/analyze", payload).then((r) => r.data);
export const chatSaathi = (payload) => api.post("/api/saathi/chat", payload).then((r) => r.data);
export const draftSaathiComplaint = (payload) => api.post("/api/saathi/draft", payload).then((r) => r.data);
export const translateSaathiPlan = (payload) => api.post("/api/saathi/translate-plan", payload).then((r) => r.data);
export const getSaathiHistory = () => api.get("/api/saathi/history").then((r) => r.data);
export const getSaathiDetail = (id) => api.get(`/api/saathi/${id}`).then((r) => r.data);
export const deleteSaathiDetail = (id) => api.delete(`/api/saathi/${id}`).then((r) => r.data);

// Audio & Translation
export const getAudioConfig = () => api.get("/api/audio/config").then((r) => r.data);
export const transcribeAudio = (blob, language, filename = "recording.webm") => {
  const formData = new FormData();
  formData.append("file", blob, filename);
  if (language) formData.append("language", language);
  return api.post("/api/audio/transcribe", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 35000,
  }).then((r) => r.data);
};
export const translateDetailed = (payload) => api.post("/api/translation/detailed", payload).then((r) => r.data);
export const detectTextLanguage = (text) => api.post("/api/translation/detect", { text }).then((r) => r.data);

// My Cases
export const createCase = (payload) => api.post("/api/cases", payload).then((r) => r.data);
export const listMyCases = (params) => api.get("/api/cases", { params }).then((r) => r.data);
export const getCaseDetail = (id) => api.get(`/api/cases/${id}`).then((r) => r.data);
export const updateCase = (id, payload) => api.put(`/api/cases/${id}`, payload).then((r) => r.data);
export const submitCase = (id) => api.post(`/api/cases/${id}/submit`).then((r) => r.data);
export const addCaseUpdate = (id, payload) => api.post(`/api/cases/${id}/updates`, payload).then((r) => r.data);
export const uploadCaseEvidence = (caseId, file, caption = "") => {
  const formData = new FormData();
  formData.append("file", file);
  if (caption) formData.append("caption", caption);
  return api.post(`/api/cases/${caseId}/evidence`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  }).then((r) => r.data);
};
export const downloadCasePdfBlob = (caseId) =>
  api.get(`/api/cases/${caseId}/pdf`, { responseType: "blob" }).then((r) => r.data);
export const downloadCaseEvidenceBlob = (caseId, evidenceId) =>
  api.get(`/api/cases/${caseId}/evidence/${evidenceId}`, { responseType: "blob" }).then((r) => r.data);

// Find Help — Verified Support Directory & OpenStreetMap Supplement
export const getHelpMeta = () => api.get("/api/help/meta").then((r) => r.data);
export const getHelpCoverage = () => api.get("/api/help/coverage").then((r) => r.data);
export const searchHelpResources = (params) => api.get("/api/help/resources", { params }).then((r) => r.data);
export const getOfflineHelpPack = () => api.get("/api/help/offline-pack").then((r) => r.data);
export const searchNearbyOsm = (params) => api.get("/api/help/nearby-osm", { params }).then((r) => r.data);

// Private SOS (JWT protected)
export const listSosContacts = () => api.get("/api/sos/contacts").then((r) => r.data);
export const addSosContact = (payload) => api.post("/api/sos/contacts", payload).then((r) => r.data);
export const updateSosContact = (id, payload) => api.put(`/api/sos/contacts/${id}`, payload).then((r) => r.data);
export const deleteSosContact = (id) => api.delete(`/api/sos/contacts/${id}`).then((r) => r.data);
export const createSosAlert = (payload) => api.post("/api/sos/alerts", payload).then((r) => r.data);
export const listSosAlerts = () => api.get("/api/sos/alerts").then((r) => r.data);

// Admin Dashboard (backend RBAC enforced)
export const getAdminStats = () => api.get("/api/admin/stats").then((r) => r.data);
export const adminListCases = (params) => api.get("/api/admin/cases", { params }).then((r) => r.data);
export const adminGetCase = (id) => api.get(`/api/admin/cases/${id}`).then((r) => r.data);
export const adminUpdateCaseStatus = (id, payload) => api.patch(`/api/admin/cases/${id}/status`, payload).then((r) => r.data);
export const adminAddCaseRemark = (id, payload) => api.post(`/api/admin/cases/${id}/remarks`, payload).then((r) => r.data);
export const adminListResources = () => api.get("/api/admin/resources").then((r) => r.data);
export const adminCreateResource = (payload) => api.post("/api/admin/resources", payload).then((r) => r.data);
export const adminUpdateResource = (id, payload) => api.put(`/api/admin/resources/${id}`, payload).then((r) => r.data);
export const adminDeleteResource = (id) => api.delete(`/api/admin/resources/${id}`).then((r) => r.data);
export const adminGetAuditLogs = (params) => api.get("/api/admin/audit-logs", { params }).then((r) => r.data);

// Services
export const findNearbyServices = (params) => api.get("/api/services/nearby", { params }).then((r) => r.data);

// Community
export const listCommunityIssues = () => api.get("/api/community/issues").then((r) => r.data);
export const getCommunityIssue = (id) => api.get(`/api/community/issues/${id}`).then((r) => r.data);
export const listCommunityResponses = (issueId) => api.get(`/api/community/issues/${issueId}/responses`).then((r) => r.data);
export const createCommunityIssue = (payload) => api.post("/api/community/issues", payload).then((r) => r.data);
export const createCommunityResponse = (issueId, payload) => api.post(`/api/community/issues/${issueId}/responses`, payload).then((r) => r.data);
export const reportCommunity = (payload) => api.post("/api/community/reports", payload).then((r) => r.data);
