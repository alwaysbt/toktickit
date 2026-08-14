const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";
export async function checkHealth() {
    const res = await fetch(`${API_URL}/api/health`);
    if (!res.ok) {
        throw new Error("Unable to connect to TokTickIT API");
    }
    return res.json();
}
// Issue 2 + Issue 4 — call the backend.
// Steps: fetch `${API_URL}/api/health`; if not ok, throw.
//        then fetch `${API_URL}/api/categories`; if not ok, throw.
//        return { online: true, categories }.
// Throwing on failure lets the UI show a single Offline/error state.
export async function checkSystem() {
    // TODO(Issue 4): implement categories fetch after health check.
    await checkHealth();
    return { online: true, categories: [] };
}
