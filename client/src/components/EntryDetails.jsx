import { useState, useEffect } from "react";
import { getFaviconUrl } from "../utils/favicon";

function ClipboardIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="2" width="6" height="4" rx="1" />
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function EntryDetails({ selectedEntry, onEdit, onDelete }) {
  const [isHovering, setIsHovering] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedUsername, setCopiedUsername] = useState(false);
  const [faviconError, setFaviconError] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);

  const faviconUrl = selectedEntry?.website ? getFaviconUrl(selectedEntry.website, 64) : null;

  useEffect(() => {
    setIsConfirmingDelete(false);
    setCopied(false);
    setCopiedUsername(false);
  }, [selectedEntry?.id]);

  const handleCopyUsername = async () => {
    if (selectedEntry?.username) {
      try {
        await navigator.clipboard.writeText(selectedEntry.username);
        setCopiedUsername(true);
        setTimeout(() => setCopiedUsername(false), 2000);
      } catch (err) {
        console.error('Failed to copy username:', err);
      }
    }
  };

  const handleCopyPassword = async () => {
    if (selectedEntry?.password) {
      try {
        await navigator.clipboard.writeText(selectedEntry.password);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch (err) {
        console.error('Failed to copy password:', err);
      }
    }
  };

  const handleEdit = () => {
    if (onEdit && selectedEntry) {
      onEdit(selectedEntry);
    }
  };

  const handleDeleteClick = () => {
    setIsConfirmingDelete(true);
  };

  const handleDeleteConfirm = () => {
    if (onDelete && selectedEntry) {
      onDelete(selectedEntry.id);
    }
    setIsConfirmingDelete(false);
  };

  const handleDeleteCancel = () => {
    setIsConfirmingDelete(false);
  };

  if (!selectedEntry) {
    return (
      <div className="details-empty">
        Select an entry to view details
      </div>
    );
  }

  return (
    <div className="details-content">
      {/* Header with logo and title */}
      <div className="details-header">
        <div className={`details-logo ${!faviconUrl || faviconError ? 'has-fallback' : ''}`}>
          {faviconUrl && !faviconError ? (
            <img 
              src={faviconUrl} 
              alt={selectedEntry.serviceName}
              onError={() => setFaviconError(true)}
              style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '12px' }}
            />
          ) : (
            selectedEntry.serviceName.charAt(0).toUpperCase()
          )}
        </div>
        <h1 className="details-title">{selectedEntry.serviceName}</h1>
      </div>

      <div className="details-card">
        <div className="details-field">
          <div className="details-label">username</div>
          <div className="password-field">
            <span className="details-value">{selectedEntry.username}</span>
            <button
              className={`copy-icon-btn ${copiedUsername ? 'copied' : ''}`}
              onClick={handleCopyUsername}
              title="Copy username"
              aria-label="Copy username"
            >
              {copiedUsername ? <CheckIcon /> : <ClipboardIcon />}
            </button>
            {copiedUsername && <span className="copied-message">Copied!</span>}
          </div>
        </div>

        <div className="details-field">
          <div className="details-label">password</div>
          <div className="password-field">
            <span
              className="password-masked"
              onMouseEnter={() => setIsHovering(true)}
              onMouseLeave={() => setIsHovering(false)}
            >
              {isHovering ? selectedEntry.password : "••••••••"}
            </span>
            <button
              className={`copy-icon-btn ${copied ? 'copied' : ''}`}
              onClick={handleCopyPassword}
              title="Copy password"
              aria-label="Copy password"
            >
              {copied ? <CheckIcon /> : <ClipboardIcon />}
            </button>
            {copied && <span className="copied-message">Copied!</span>}
          </div>
        </div>
      </div>

      {selectedEntry.website && (
        <div className="details-website">
          <a 
            href={selectedEntry.website} 
            target="_blank" 
            rel="noopener noreferrer"
          >
            {selectedEntry.website}
          </a>
        </div>
      )}

      <div className="details-actions">
        {isConfirmingDelete ? (
          <div className="details-delete-confirm">
            <span className="details-delete-confirm-text">
              Delete entry <strong>{selectedEntry.serviceName}</strong>? This cannot be undone.
            </span>
            <div className="details-delete-confirm-buttons">
              <button
                onClick={handleDeleteCancel}
                className="details-button cancel"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                className="details-button delete-confirm"
              >
                Yes, delete
              </button>
            </div>
          </div>
        ) : (
          <>
            <button onClick={handleEdit} className="details-button edit">
              Edit
            </button>
            <button onClick={handleDeleteClick} className="details-button delete">
              Delete
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default EntryDetails;