import { Routes, Route } from 'react-router-dom'
import MainLayout from './layouts/MainLayout'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import VaultPage from './pages/VaultPage'
import { useAuth } from "./context/AuthContext";

import { useEffect, useState } from "react";
const API_URL = import.meta.env.VITE_API_URL;

function App() {
  const API_BASE_URL = import.meta.env.VITE_API_URL;
  const { accessToken, setAuth, clearAuth } = useAuth();

  useEffect(() => {
    if (!accessToken) return;

    const fetchMe = async () => {
      const res = await fetch(`${API_BASE_URL}/api/auth/me`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${accessToken}`
        },
      });

      if (res.ok) {
        const user = await res.json();
        setAuth(user, accessToken);
      } else if (res.status === 401) {
        clearAuth();
      }
    };

    fetchMe();
  }, [accessToken, setAuth, clearAuth]);
  return (
    <MainLayout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/vault" element={<VaultPage />} />
      </Routes>
    </MainLayout>
  )
}

export default App