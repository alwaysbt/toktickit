import { useState } from "react";
import { checkHealth, Category } from "./api.js";

// UI states: idle, loading, success, error.
type UiState = "idle" | "loading" | "success" | "error";

export default function App() {
  const [state, setState] = useState<UiState>("idle");
  const [categories] = useState<Category[]>([]);
  const [errorMsg, setErrorMsg] = useState<string>("");
  void categories;

  async function handleCheck() {
    setState("loading");
    setErrorMsg("");
    try {
      await checkHealth();
      setState("success");
    } catch (err: unknown) {
      setState("error");
      const message = err instanceof Error ? err.message : "Unable to connect to TokTickIT API";
      setErrorMsg(message);
    }
  }

  return (
    <div className="container py-5" style={{ maxWidth: 640 }}>
      <h1 className="h3 mb-4">
        TokTickIT <span className="text-success">IT Service Desk</span>
      </h1>

      <button className="btn btn-success" onClick={handleCheck} disabled={state === "loading"}>
        {state === "loading" ? "Loading…" : "Check System"}
      </button>

      {state === "success" && (
        <div className="mt-4">
          <p className="mb-0">System Status: Online</p>
        </div>
      )}

      {state === "error" && (
        <div className="mt-4">
          <p className="mb-1">System Status: Offline</p>
          <p className="text-muted">{errorMsg}</p>
        </div>
      )}
    </div>
  );
}
