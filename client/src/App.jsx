import { useEffect, useState } from "react";


const API_URL = import.meta.env.VITE_API_URL;

function App() {
  const [status, setStatus] = useState("loading...");

  useEffect(() => {
    fetch(`${API_URL}/health`)
      .then(res => res.json())
      .then(data => setStatus(data.status))
      .catch(() => setStatus("error"));
  }, []);

  return (
    <div>
      <h1>Connected to backend. Backend status: {status}</h1>
    </div>
  );
}

export default App;