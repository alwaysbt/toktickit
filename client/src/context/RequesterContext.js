import { jsx as _jsx } from "react/jsx-runtime";
import { createContext, useContext, useState, useEffect } from "react";
import { fetchRequesters } from "../api";
const STORAGE_KEY = "toktickit_current_requester";
const RequesterContext = createContext(undefined);
export const RequesterProvider = ({ children }) => {
    const [currentRequester, setCurrentRequesterState] = useState(() => {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            return saved ? JSON.parse(saved) : null;
        }
        catch {
            return null;
        }
    });
    const [requesters, setRequesters] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isSelectorOpen, setIsSelectorOpen] = useState(false);
    const loadRequesters = async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await fetchRequesters(true);
            setRequesters(data);
            // If no requester selected or previously selected user is no longer active, select none or prompt
            if (!currentRequester && data.length > 0) {
                // Open selector modal if none selected
                setIsSelectorOpen(true);
            }
        }
        catch (err) {
            const message = err instanceof Error ? err.message : "Unable to load development requesters";
            setError(message);
        }
        finally {
            setLoading(false);
        }
    };
    useEffect(() => {
        loadRequesters();
    }, []);
    const setCurrentRequester = (user) => {
        setCurrentRequesterState(user);
        if (user) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
        }
        else {
            localStorage.removeItem(STORAGE_KEY);
        }
    };
    const openSelector = () => setIsSelectorOpen(true);
    const closeSelector = () => {
        // Only allow closing if a requester is already selected
        if (currentRequester) {
            setIsSelectorOpen(false);
        }
    };
    return (_jsx(RequesterContext.Provider, { value: {
            currentRequester,
            setCurrentRequester,
            requesters,
            loading,
            error,
            refreshRequesters: loadRequesters,
            isSelectorOpen,
            openSelector,
            closeSelector,
        }, children: children }));
};
export function useRequester() {
    const context = useContext(RequesterContext);
    if (!context) {
        throw new Error("useRequester must be used within a RequesterProvider");
    }
    return context;
}
