export const logout = async () => {
  const API_BASE_URL = import.meta.env.VITE_API_URL;

  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/logout`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
    });

    return res.ok;
  } catch (err) {
    return false;
  }
};
