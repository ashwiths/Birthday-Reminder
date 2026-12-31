import api from "./api.js";

export async function getBirthdays() {
  const { data } = await api.get("/api/birthdays");
  return data;
}

export async function createBirthday(payload) {
  const { data } = await api.post("/api/birthdays", payload);
  return data;
}

export async function deleteBirthday(id) {
  const { data } = await api.delete(`/api/birthdays/${id}`);
  return data;
}
