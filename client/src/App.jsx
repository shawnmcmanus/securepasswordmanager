import { Routes, Route } from 'react-router-dom'
import MainLayout from './layouts/MainLayout'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import VaultPage from './pages/VaultPage'

import { useEffect, useState } from "react";
const API_URL = import.meta.env.VITE_API_URL;

function App() {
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