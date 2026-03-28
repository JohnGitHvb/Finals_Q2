export const API_BASE = "http://localhost:5211/api/todos";
export const VERIFY_URL = "http://localhost:5211/api/todos/verify";
export const TAMPER_URL = (id: string) => `http://localhost:5211/api/todos/tamper/${id}`;
