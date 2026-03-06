import "../styles/VaultPage.css";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useState, useEffect, useCallback, useRef } from "react";
import EntryDetails from "../components/EntryDetails";
import EntryItem from "../components/EntryItem";
import EntryForm from "../components/EntryForm";
import { getVaultItems, createVaultItem, updateVaultItem, deleteVaultItem } from "../services/vaultService";
import { importEncryptionKey } from "../utils/crypto";
import { getApiUrl } from "../utils/api";

function VaultPage() {
  const { user, isAuthenticated, loading, accessToken, clearAuth, refreshAccessToken } = useAuth();
  const navigate = useNavigate();
  const [entries, setEntries] = useState([]);
  const [selectedEntryId, setSelectedEntryId] = useState(null);
  const [isLoadingEntries, setIsLoadingEntries] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [encryptionKey, setEncryptionKey] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Keep a ref in sync with accessToken so callbacks always read the latest
  // value without needing to declare it as a useCallback dependency (which
  // would cause spurious re-fetches after a silent token refresh).
  const accessTokenRef = useRef(accessToken);
  useEffect(() => {
    accessTokenRef.current = accessToken;
  }, [accessToken]);

  // Get encryption key from sessionStorage
  useEffect(() => {
    const storedKey = sessionStorage.getItem("encryptionKey");
    if (storedKey) {
      importEncryptionKey(storedKey)
        .then(key => setEncryptionKey(key))
        .catch(err => {
          console.error("Failed to import encryption key:", err);
          setError("Failed to load encryption key. Please log in again.");
        });
    } else {
      const doLogout = async () => {
        try {
          await fetch(`${getApiUrl()}/api/auth/logout`, {
            method: "POST",
            credentials: "include",
          });
        } catch (err) {
          console.error("Logout error:", err);
        } finally {
          clearAuth();
          navigate("/login");
        }
      };
      doLogout();
    }
  }, []);

  const fetchEntries = useCallback(async () => {
    if (!encryptionKey || !accessTokenRef.current) {
      return;
    }

    setIsLoadingEntries(true);
    setError(null);

    try {
      let token = accessTokenRef.current;
      let fetchedEntries;

      try {
        fetchedEntries = await getVaultItems(encryptionKey, token);
      } catch (err) {
        if (err.status === 401) {
          // Access token expired — silently refresh and retry once
          token = await refreshAccessToken();
          accessTokenRef.current = token;
          fetchedEntries = await getVaultItems(encryptionKey, token);
        } else {
          throw err;
        }
      }

      setEntries(fetchedEntries);

      // Use the functional form so we don't need selectedEntryId as a dep
      // (which would cause a re-fetch every time the user clicks an entry).
      setSelectedEntryId(prevId => {
        if (fetchedEntries.length === 0) return null;
        if (!prevId) return fetchedEntries[0].id;
        return prevId;
      });
    } catch (err) {
      console.error("Error fetching vault items:", err);
      setError(err.message || "Failed to load vault items");
    } finally {
      setIsLoadingEntries(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [encryptionKey, refreshAccessToken]);

  useEffect(() => {
    if (encryptionKey && isAuthenticated) {
      fetchEntries();
    }
  }, [encryptionKey, isAuthenticated, fetchEntries]);

  const handleAddEntry = () => {
    setEditingEntry(null);
    setShowForm(true);
  };

  const handleEditEntry = (entry) => {
    setEditingEntry(entry);
    setShowForm(true);
  };

  const handleDeleteEntry = async (entryId) => {
    try {
      let token = accessTokenRef.current;
      try {
        await deleteVaultItem(entryId, token);
      } catch (err) {
        if (err.status === 401) {
          token = await refreshAccessToken();
          accessTokenRef.current = token;
          await deleteVaultItem(entryId, token);
        } else {
          throw err;
        }
      }
      setEntries(prev => prev.filter(e => e.id !== entryId));
      if (selectedEntryId === entryId) {
        const remainingEntries = entries.filter(e => e.id !== entryId);
        setSelectedEntryId(remainingEntries.length > 0 ? remainingEntries[0].id : null);
      }
    } catch (err) {
      console.error("Error deleting entry:", err);
      setError(err.message || "Failed to delete entry");
    }
  };

  const handleFormSubmit = async (entryData) => {
    if (!encryptionKey || !accessTokenRef.current) {
      setError("Missing encryption key or access token");
      return;
    }

    try {
      let token = accessTokenRef.current;

      const runSave = async (t) => {
        if (editingEntry) {
          return await updateVaultItem(editingEntry.id, entryData, encryptionKey, t);
        } else {
          return await createVaultItem(entryData, encryptionKey, t);
        }
      };

      let result;
      try {
        result = await runSave(token);
      } catch (err) {
        if (err.status === 401) {
          token = await refreshAccessToken();
          accessTokenRef.current = token;
          result = await runSave(token);
        } else {
          throw err;
        }
      }

      if (editingEntry) {
        setEntries(prev => prev.map(e => e.id === result.id ? result : e));
      } else {
        setEntries(prev => [...prev, result]);
      }
      setSelectedEntryId(result.id);
      setShowForm(false);
      setEditingEntry(null);
      setError(null);
    } catch (err) {
      console.error("Error saving entry:", err);
      setError(err.message || "Failed to save entry");
      throw err;
    }
  };

  const handleFormCancel = () => {
    setShowForm(false);
    setEditingEntry(null);
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }

  const fuzzyMatch = (text, query) => {
    if (!query) return true;
    const t = text.toLowerCase();
    const q = query.toLowerCase();
    let ti = 0;
    for (let qi = 0; qi < q.length; qi++) {
      ti = t.indexOf(q[qi], ti);
      if (ti === -1) return false;
      ti++;
    }
    return true;
  };

  const filteredEntries = entries.filter(entry =>
    fuzzyMatch(entry.serviceName || "", searchQuery)
  );

  const selectedEntry = entries.find(entry => entry.id === selectedEntryId);

  return (
    <div className="vault-container">
      <div className="vault-topbar">
        <div className="vault-search-wrapper">
          <span className="vault-search-icon">🔍</span>
          <input
            type="text"
            className="vault-search"
            placeholder="Search entries..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button className="vault-search-clear" onClick={() => setSearchQuery("")} aria-label="Clear search">
              ✕
            </button>
          )}
        </div>
        <button onClick={handleAddEntry}> + Add Entry </button>
      </div>

      {error && (
        <div className="vault-error" style={{
          padding: "10px",
          margin: "10px",
          backgroundColor: "#fee",
          color: "#c00",
          borderRadius: "4px"
        }}>
          {error}
        </div>
      )}

      <div className="vault-content">
        {isLoadingEntries ? (
          <div style={{ padding: "20px", textAlign: "center" }}>Loading vault items...</div>
        ) : showForm ? (
          <div className="vault-details vault-details--form">
            <EntryForm
              entry={editingEntry}
              onSubmit={handleFormSubmit}
              onCancel={handleFormCancel}
            />
          </div>
        ) : (
          <>
            <div className="vault-sidebar">
              {entries.length === 0 ? (
                <div style={{ padding: "20px", textAlign: "center", color: "#666" }}>
                  No entries yet. Click "Add Entry" to get started.
                </div>
              ) : filteredEntries.length === 0 ? (
                <div style={{ padding: "20px", textAlign: "center", color: "#666" }}>
                  No matching entries found.
                </div>
              ) : (
                filteredEntries.map(entry => (
                  <EntryItem
                    key={entry.id}
                    entry={entry}
                    isSelected={selectedEntryId === entry.id}
                    onClick={() => setSelectedEntryId(entry.id)}
                  />
                ))
              )}
            </div>
            <div className="vault-details">
              <EntryDetails
                selectedEntry={selectedEntry}
                onEdit={handleEditEntry}
                onDelete={handleDeleteEntry}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default VaultPage;