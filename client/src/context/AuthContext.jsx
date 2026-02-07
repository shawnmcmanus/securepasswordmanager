import { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

function AuthProvider({ children }) {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [user, setUser] = useState(null);
    const [accessToken, setAccessToken] = useState(null);
    const [loading, setLoading] = useState(false);

    const setAuth = (userData, token) => { 
        setUser(userData);
        setAccessToken(token);
        setIsAuthenticated(true);
     };

    const clearAuth = () => {
        setUser(null);
        setAccessToken(null);
        setIsAuthenticated(false);
    };

    return (
        <AuthContext.Provider
            value={{ user, accessToken, isAuthenticated, loading, setLoading, setAuth, clearAuth }}
        >
            {children}
        </AuthContext.Provider>
    )

}

const useAuth = () => useContext(AuthContext);

export { AuthContext, AuthProvider, useAuth };