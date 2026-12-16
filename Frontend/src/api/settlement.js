import api from "./axios";

export const getGroupSettlements = (groupId) =>
  api.get(`/settlements/${groupId}`);

export const createSettlement = (groupId, data) =>
  api.post(`/settlements/${groupId}`, data);

export const getUserSettlements = () =>
  api.get("/settlements/user");

export const getSettlementSuggestions = (groupId) =>
  api.get(`/expenses/${groupId}/settlements`);
