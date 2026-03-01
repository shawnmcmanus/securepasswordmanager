import "../styles/VaultPage.css";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useState, useEffect, useCallback } from "react";
import EntryDetails from "../components/EntryDetails";
import EntryItem from "../components/EntryItem";
import EntryForm from "../components/EntryForm";
import { getVaultItems, createVaultItem, updateVaultItem, deleteVaultItem } from "../services/vaultService";
import { importEncryptionKey } from "../utils/crypto";

function VaultPage() {
  const { user, isAuthenticated, loading, accessToken } = useAuth();
  const [entries, setEntries] = useState([]);
  const [selectedEntryId, setSelectedEntryId] = useState(null);
  const [isLoadingEntries, setIsLoadingEntries] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [encryptionKey, setEncryptionKey] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Get encryption key from sessionStorage
  // TODO: Remove hardcoded key and implement proper key derivation during login
  useEffect(() => {
    const storedKey = sessionStorage.getItem("encryptionKey");
    if (storedKey) {
      // Import the key from stored material
      importEncryptionKey(storedKey)
        .then(key => setEncryptionKey(key))
        .catch(err => {
          console.error("Failed to import encryption key:", err);
          setError("Failed to load encryption key. Please log in again.");
        });
    } else {
      // HARDCODED KEY FOR TESTING ONLY - REMOVE IN PRODUCTION
      // This is a 32-byte (256-bit) key encoded as base64 for AES-256
      // TODO: Replace with proper key derivation from master password during login
      const testKeyBase64 = "NtFcvGuj7n+TZ0uYOfUf++i9QHKZZZoMWU84A5q52nc=";
      console.warn("⚠️ Using hardcoded encryption key for testing. This should be removed in production!");
      importEncryptionKey(testKeyBase64)
        .then(key => setEncryptionKey(key))
        .catch(err => {
          console.error("Failed to import hardcoded encryption key:", err);
          setError("Failed to load encryption key.");
        });
    }
  }, []);

  const fetchEntries = useCallback(async () => {
    if (!encryptionKey || !accessToken) {
      return;
    }

    setIsLoadingEntries(true);
    setError(null);
    
    try {
      const fetchedEntries = await getVaultItems(encryptionKey, accessToken);
      setEntries(fetchedEntries);
      
      // Auto-select first entry if available and none selected
      if (fetchedEntries.length > 0 && !selectedEntryId) {
        setSelectedEntryId(fetchedEntries[0].id);
      } else if (fetchedEntries.length === 0) {
        setSelectedEntryId(null);
      }
    } catch (err) {
      console.error("Error fetching vault items:", err);
      setError(err.message || "Failed to load vault items");
    } finally {
      setIsLoadingEntries(false);
    }
  }, [encryptionKey, accessToken, selectedEntryId]);

  useEffect(() => {
    if (encryptionKey && accessToken && isAuthenticated) {
      fetchEntries();
    }
  }, [encryptionKey, accessToken, isAuthenticated, fetchEntries]);

  const handleAddEntry = () => {
    setEditingEntry(null);
    setShowForm(true);
  };

  const handleEditEntry = (entry) => {
    setEditingEntry(entry);
    setShowForm(true);
  };

  const handleDeleteEntry = async (entryId) => {
    if (!window.confirm("Are you sure you want to delete this entry?")) {
      return;
    }

    try {
      await deleteVaultItem(entryId, accessToken);
      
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
    if (!encryptionKey || !accessToken) {
      setError("Missing encryption key or access token");
      return;
    }

    try {
      if (editingEntry) {
        const updatedEntry = await updateVaultItem(editingEntry.id, entryData, encryptionKey, accessToken);
        setEntries(prev => prev.map(e => e.id === updatedEntry.id ? updatedEntry : e));
        setSelectedEntryId(updatedEntry.id);
      } else {
        const newEntry = await createVaultItem(entryData, encryptionKey, accessToken);
        setEntries(prev => [...prev, newEntry]);
        setSelectedEntryId(newEntry.id);
      }
      
      setShowForm(false);
      setEditingEntry(null);
      setError(null);
    } catch (err) {
      console.error("Error saving entry:", err);
      setError(err.message || "Failed to save entry");
      throw err; // Re-throw so form can handle it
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
          <div className="vault-details">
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
