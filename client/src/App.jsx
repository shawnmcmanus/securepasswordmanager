import { Routes, Route } from 'react-router-dom'
import MainLayout from './layouts/MainLayout'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import VaultPage from './pages/VaultPage'
import FaqPage from './pages/FaqPage'
import { useAuth } from "./context/AuthContext";
import { getApiUrl } from "./utils/api";

import { useEffect } from "react";

function App() {
  const API_BASE_URL = getApiUrl();
  const { accessToken, setAuth, clearAuth } = useAuth();

  useEffect(() => {
    if (accessToken) {
      return;
    }

    const fetchRefresh = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
        });

        if (res.ok) {
          const { access_token: newAccessToken } = await res.json();
          await fetchMe(newAccessToken);
        } else {
          clearAuth();
        }
      } catch (error) {
        console.error("Refresh error:", error);
        clearAuth();
      }
    };

    const fetchMe = async (token) => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/auth/me`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
          },
          credentials: "include",
        });

        if (res.ok) {
          const user = await res.json();
          setAuth(user, token);
        } else {
          clearAuth();
        }
      } catch (error) {
        console.error("Me error:", error);
        clearAuth();
      }
    };

    fetchRefresh();
  }, [API_BASE_URL, accessToken, setAuth, clearAuth]);
  return (
    <MainLayout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/vault" element={<VaultPage />} />
        <Route path="/faq" element={<FaqPage />} />
      </Routes>
    </MainLayout>
  )
}

export default App