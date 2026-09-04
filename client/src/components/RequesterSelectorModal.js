import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState, useEffect } from "react";
import { useRequester } from "../context/RequesterContext";
export const RequesterSelectorModal = () => {
    const { currentRequester, setCurrentRequester, requesters, loading, error, refreshRequesters, isSelectorOpen, closeSelector, } = useRequester();
    const [selectedId, setSelectedId] = useState("");
    useEffect(() => {
        if (currentRequester) {
            setSelectedId(currentRequester.id);
        }
        else if (requesters.length > 0) {
            setSelectedId(requesters[0].id);
        }
    }, [currentRequester, requesters]);
    if (!isSelectorOpen && currentRequester) {
        return null;
    }
    const handleContinue = (e) => {
        e.preventDefault();
        if (selectedId === "")
            return;
        const found = requesters.find((u) => u.id === Number(selectedId));
        if (found) {
            setCurrentRequester(found);
            closeSelector();
        }
    };
    return (_jsx("div", { className: "modal fade show d-block", tabIndex: -1, role: "dialog", "aria-modal": "true", style: { backgroundColor: "rgba(28, 45, 36, 0.65)" }, children: _jsx("div", { className: "modal-dialog modal-dialog-centered", style: { maxWidth: 520 }, children: _jsxs("div", { className: "modal-content zg-card border-0 shadow-lg p-3", children: [_jsx("div", { className: "modal-header border-0 pb-0", children: _jsxs("div", { className: "w-100 text-center", children: [_jsx("div", { className: "d-inline-flex align-items-center justify-content-center bg-light rounded-circle mb-3", style: { width: 56, height: 56 }, children: _jsxs("svg", { xmlns: "http://www.w3.org/2000/svg", width: "28", height: "28", viewBox: "0 0 24 24", fill: "none", stroke: "#006B3C", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("path", { d: "M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" }), _jsx("circle", { cx: "12", cy: "7", r: "4" })] }) }), _jsx("h4", { className: "modal-title fw-bold text-dark mb-1", children: "Select Development Requester" }), _jsx("p", { className: "text-muted", style: { fontSize: "0.875rem" }, children: "Choose a development requester to simulate the current requester context for Lab 2. This is for testing only and is not a login screen." })] }) }), _jsxs("div", { className: "modal-body pt-2", children: [loading && (_jsxs("div", { className: "text-center py-4", children: [_jsx("div", { className: "spinner-border text-success", role: "status", children: _jsx("span", { className: "visually-hidden", children: "Loading requesters..." }) }), _jsx("p", { className: "text-muted mt-2 mb-0", style: { fontSize: "0.875rem" }, children: "Loading active requesters from database..." })] })), error && !loading && (_jsxs("div", { className: "alert alert-danger mb-3", role: "alert", children: [_jsx("div", { className: "fw-semibold", children: "API Connection Error" }), _jsx("div", { style: { fontSize: "0.875rem" }, children: error }), _jsx("button", { type: "button", className: "btn btn-sm btn-outline-danger mt-2", onClick: refreshRequesters, children: "Retry" })] })), !loading && !error && requesters.length === 0 && (_jsx("div", { className: "alert alert-warning mb-3", role: "alert", children: "No active development requesters found in database. Please run the database seed script." })), !loading && !error && requesters.length > 0 && (_jsxs("form", { onSubmit: handleContinue, children: [_jsxs("div", { className: "mb-3", children: [_jsxs("label", { htmlFor: "requesterSelect", className: "zg-label", children: ["Development Requester ", _jsx("span", { className: "zg-required", children: "*" })] }), _jsx("select", { id: "requesterSelect", className: "form-select zg-input", value: selectedId, onChange: (e) => setSelectedId(Number(e.target.value)), required: true, children: requesters.map((user) => (_jsxs("option", { value: user.id, children: [user.name, " (", user.department, " \u2014 ", user.email, ")"] }, user.id))) })] }), _jsxs("div", { className: "p-2 mb-3 rounded", style: { backgroundColor: "#EAF6EF", border: "1px solid #DDE5E0", fontSize: "0.8125rem" }, children: [_jsx("span", { className: "fw-semibold text-success me-1", children: "\u2139\uFE0F Note:" }), "Only active development requesters are shown. Inactive accounts are excluded."] }), _jsxs("div", { className: "p-3 mb-4 rounded", style: { backgroundColor: "#F1F5F3", border: "1px solid #DDE5E0" }, children: [_jsx("div", { className: "fw-semibold", style: { fontSize: "0.85rem", color: "#1C2D24" }, children: "\uD83D\uDEE1\uFE0F Authentication coming in Lab 3" }), _jsx("div", { className: "text-muted", style: { fontSize: "0.775rem" }, children: "In Lab 3, this selection will be replaced with secure authentication so you can access the system with your own credentials." })] }), _jsxs("div", { className: "d-flex justify-content-end gap-2", children: [currentRequester && (_jsx("button", { type: "button", className: "btn btn-zg-outline px-3", onClick: closeSelector, children: "Cancel" })), _jsx("button", { type: "submit", className: "btn btn-zg-primary px-4", disabled: selectedId === "", children: "Continue \u2192" })] })] }))] })] }) }) }));
};
