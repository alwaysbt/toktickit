import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
import { checkHealth } from "./api.js";
export default function App() {
    const [state, setState] = useState("idle");
    const [categories] = useState([]);
    const [errorMsg, setErrorMsg] = useState("");
    void categories;
    async function handleCheck() {
        setState("loading");
        setErrorMsg("");
        try {
            await checkHealth();
            setState("success");
        }
        catch (err) {
            setState("error");
            const message = err instanceof Error ? err.message : "Unable to connect to TokTickIT API";
            setErrorMsg(message);
        }
    }
    return (_jsxs("div", { className: "container py-5", style: { maxWidth: 640 }, children: [_jsxs("h1", { className: "h3 mb-4", children: ["TokTickIT ", _jsx("span", { className: "text-success", children: "IT Service Desk" })] }), _jsx("button", { className: "btn btn-success", onClick: handleCheck, disabled: state === "loading", children: state === "loading" ? "Loading…" : "Check System" }), state === "success" && (_jsx("div", { className: "mt-4", children: _jsx("p", { className: "mb-0", children: "System Status: Online" }) })), state === "error" && (_jsxs("div", { className: "mt-4", children: [_jsx("p", { className: "mb-1", children: "System Status: Offline" }), _jsx("p", { className: "text-muted", children: errorMsg })] }))] }));
}
