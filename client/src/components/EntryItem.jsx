import { useState } from "react";
import { getFaviconUrl } from "../utils/favicon";

function EntryItem({ entry, isSelected, onClick }) {
  const [faviconError, setFaviconError] = useState(false);
  const faviconUrl = getFaviconUrl(entry.website, 32);

  return (
    <div 
      className={`entry-item ${isSelected ? 'selected' : ''}`}
      onClick={onClick}
    >
      <div className={`entry-icon ${!faviconUrl || faviconError ? 'has-fallback' : ''}`}>
        {faviconUrl && !faviconError ? (
          <img 
            src={faviconUrl} 
            alt={entry.serviceName}
            onError={() => setFaviconError(true)}
            style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '6px' }}
          />
        ) : (
          entry.serviceName.charAt(0).toUpperCase()
        )}
      </div>
      <div className="entry-info">
        <div className="entry-service-name">{entry.serviceName}</div>
        <div className="entry-username">{entry.username}</div>
      </div>
    </div>
  );
}

export default EntryItem;
