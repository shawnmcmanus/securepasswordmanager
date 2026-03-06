import { createContext, useContext, useState, useCallback } from "react";
import { getApiUrl } from "../utils/api";

const AuthContext = createContext(null);

function AuthProvider({ children }) {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [user, setUser] = useState(null);
    const [accessToken, setAccessToken] = useState(null);
    const [loading, setLoading] = useState(true);

    const setAuth = useCallback((userData, token) => { 
        setUser(userData);
        setAccessToken(token);
        setIsAuthenticated(true);
        setLoading(false);
     }, []);

    const clearAuth = useCallback(() => {
        setUser(null);
        setAccessToken(null);
        setIsAuthenticated(false);
        setLoading(false);
    }, []);

    // Silently exchange the HttpOnly refresh-token cookie for a new access token.
    // Returns the new token on success, or throws (after calling clearAuth) on failure.
    const refreshAccessToken = useCallback(async () => {
        const API_BASE_URL = getApiUrl();
        const res = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
            method: "POST",
            credentials: "include",
        });
        if (!res.ok) {
            clearAuth();
            throw new Error("Session expired. Please log in again.");
        }
        const { access_token: newToken } = await res.json();
        setAccessToken(newToken);
        return newToken;
    }, [clearAuth]);

    return (
        <AuthContext.Provider value={{
            user,
            accessToken,
            isAuthenticated,
            loading,
            setLoading,
            setAuth,
            clearAuth,
            refreshAccessToken
        }}>
            {children}
        </AuthContext.Provider>
    )

}

const useAuth = () => useContext(AuthContext);

export { AuthContext, AuthProvider, useAuth };