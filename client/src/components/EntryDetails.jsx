import { useState } from "react";
import { getFaviconUrl } from "../utils/favicon";

function EntryDetails({ selectedEntry }) {
  const [isHovering, setIsHovering] = useState(false);
  const [copied, setCopied] = useState(false);
  const [faviconError, setFaviconError] = useState(false);

  const faviconUrl = selectedEntry?.website ? getFaviconUrl(selectedEntry.website, 64) : null;

  const handleCopyPassword = async () => {
    if (selectedEntry?.password) {
      try {
        await navigator.clipboard.writeText(selectedEntry.password);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000); // Hide "Copied!" after 2 seconds
      } catch (err) {
        console.error('Failed to copy password:', err);
      }
    }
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
          <div className="details-value">{selectedEntry.username}</div>
        </div>

        <div className="details-field">
          <div className="details-label">password</div>
          <div className="password-field">
            <span 
              className="password-masked"
              onMouseEnter={() => setIsHovering(true)}
              onMouseLeave={() => setIsHovering(false)}
              onClick={handleCopyPassword}
              style={{ cursor: 'pointer' }}
            >
              {isHovering ? selectedEntry.password : "••••••••"}
            </span>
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
    </div>
  );
}

export default EntryDetails;