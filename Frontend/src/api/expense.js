import api from "./axios";

export const createExpense = (groupId, data) =>
  api.post(`/expenses/${groupId}`, data);

export const getGroupExpenses = (groupId) =>
  api.get(`/expenses/${groupId}`);

export const getGroupBalances = (groupId) =>
  api.get(`/expenses/${groupId}/balances`);

export const deleteExpense = (expenseId) =>
  api.delete(`/expenses/${expenseId}`);

export const getUserExpenses = () =>
  api.get("/expenses/user");
