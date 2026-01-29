export const logout = async () => {
  const API_BASE_URL = import.meta.env.VITE_API_URL;

  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/logout`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!res.ok) {
      console.error("Logout failed on backend");
      return;
    } else {
      const data = await res.json();
      console.log(data.message);
      return true;
    }
  } catch (err) {
    console.error(err);
    return false;
  }
};
