import { useState } from "react";
import * as api from "./api";
import type { Category } from "./api";

// UI states: idle, loading, success, error.
type UiState = "idle" | "loading" | "success" | "error";

export default function App() {
  const [state, setState] = useState<UiState>("idle");
  const [categories, setCategories] = useState<Category[]>([]);
  const [errorMsg, setErrorMsg] = useState<string>("");

  async function handleCheck() {
    setState("loading");
    setErrorMsg("");
    try {
      const res = await api.checkSystem();
      setCategories(res.categories);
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
        TokTickIT <span className="text-secondary fw-normal">IT Service Desk</span>
      </h1>

      <button
        className="btn btn-success mb-3"
        onClick={handleCheck}
        disabled={state === "loading"}
      >
        {state === "loading" ? "loading..." : "Check System"}
      </button>

      {state === "success" && (
        <div className="mt-3">
          <p className="mb-3">System Status: Online</p>
          <p className="fw-semibold mb-2">Supported Request Categories:</p>
          <div className="table-responsive">
            <table className="table table-bordered table-striped align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th scope="col" style={{ width: "60px" }} className="text-center">#</th>
                  <th scope="col">Category Name</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((cat, index) => (
                  <tr key={cat.id}>
                    <td className="text-center fw-bold">{index + 1}</td>
                    <td>{cat.name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {state === "error" && (
        <div className="mt-3">
          <p className="mb-1">System Status: Offline</p>
          <p className="text-muted">{errorMsg}</p>
        </div>
      )}
    </div>
  );
}
