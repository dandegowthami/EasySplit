import api from "./axios";

export const getMyGroups = () => api.get("/groups");

export const getGroupById = (groupId) => api.get(`/groups/${groupId}`);

export const createGroup = (name) => api.post("/groups", { name });

export const addMember = (groupId, email) =>
  api.post(`/groups/${groupId}/members`, { email });

export const removeMember = (groupId, userId) =>
  api.delete(`/groups/${groupId}/members/${userId}`);

export const deleteGroup = (groupId) => api.delete(`/groups/${groupId}`);