import api from "./api.js";

export async function getPlans() {
  const { data } = await api.get("/api/plans");
  return data.plans;
}

export async function createOrder(planId) {
  const { data } = await api.post("/api/payment/create-order", {
    plan_id: planId,
  });
  return data;
}

export async function verifyPayment(payload) {
  const { data } = await api.post("/api/payment/verify", payload);
  return data;
}

export async function selectPlan(planId) {
  const { data } = await api.post("/api/payment/select-plan", {
    plan_id: planId,
  });
  return data;
}

export async function getBilling() {
  const { data } = await api.get("/api/billing");
  return data;
}
