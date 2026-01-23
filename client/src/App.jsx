import { useEffect, useState } from "react";


const API_URL = import.meta.env.VITE_API_URL;

function App() {
  const [status, setStatus] = useState("loading...");
  const [database, setDatabase] = useState("loading...");

  useEffect(() => {
    fetch(`${API_URL}/health`)
      .then(res => res.json())
      .then(data => setStatus(data.status))
      .catch(() => setStatus("error"));
  }, []);

  useEffect(() => {
    fetch(`${API_URL}/health/db`)
      .then(res => res.json())
      .then(data => setDatabase(data.database))
      .catch(() =>  setDatabase("error"));
  }, []);

  return (
    <div>
      <h1>Connected to backend. Backend status: {status}.</h1>
      <h1>Database status: {database}.</h1>
    </div>
  );
}

export default App;