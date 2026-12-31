import api from "./api.js";

export async function getPlans() {
  const { data } = await api.get("/api/plans");
  return data.plans;
}

export async function selectPlan(planId) {
  const { data } = await api.post("/api/payment/select-plan", {
    plan_id: planId,
  });
  return data;
}
