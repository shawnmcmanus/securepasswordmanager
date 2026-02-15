import "../styles/VaultPage.css";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useState, useEffect } from "react";
import EntryDetails from "../components/EntryDetails";
import EntryItem from "../components/EntryItem";

const mockEntries = [
  {
    id: 1,
    serviceName: "Dropbox",
    username: "wendy.c.appleseed@gmail.com",
    password: "MySecurePassword123!",
    website: "https://www.dropbox.com"
  },
  {
    id: 2,
    serviceName: "Amazon",
    username: "wendy.c.appleseed@gmail.com",
    password: "AmazonPass456!",
    website: "https://www.amazon.com"
  },
  {
    id: 3,
    serviceName: "Facebook",
    username: "wendy.appleseed@facebook.com",
    password: "FbSecure2024!",
    website: "https://www.facebook.com"
  },
  {
    id: 4,
    serviceName: "Gmail",
    username: "wendy.c.appleseed@gmail.com",
    password: "GmailPass789!",
    website: "https://mail.google.com"
  },
  {
    id: 5,
    serviceName: "GitHub",
    username: "wendy.appleseed",
    password: "GitHubDev2024!",
    website: "https://github.com"
  },
  {
    id: 6,
    serviceName: "Netflix",
    username: "wendy.appleseed@netflix.com",
    password: "NetflixWatch123!",
    website: "https://www.netflix.com"
  },
  {
    id: 7,
    serviceName: "Spotify",
    username: "wendy.appleseed@spotify.com",
    password: "SpotifyMusic456!",
    website: "https://www.spotify.com"
  },
  {
    id: 8,
    serviceName: "Twitter",
    username: "@wendy_appleseed",
    password: "TwitterX2024!",
    website: "https://twitter.com"
  },
  {
    id: 9,
    serviceName: "Instagram",
    username: "wendy.appleseed",
    password: "InstaGram789!",
    website: "https://www.instagram.com"
  },
  {
    id: 10,
    serviceName: "LinkedIn",
    username: "wendy.appleseed@linkedin.com",
    password: "LinkedInPro123!",
    website: "https://www.linkedin.com"
  },
  {
    id: 11,
    serviceName: "PayPal",
    username: "wendy.c.appleseed@gmail.com",
    password: "PayPalSecure456!",
    website: "https://www.paypal.com"
  },
  {
    id: 12,
    serviceName: "Apple ID",
    username: "wendy.c.appleseed@icloud.com",
    password: "AppleID2024!",
    website: "https://appleid.apple.com"
  },
  {
    id: 13,
    serviceName: "Microsoft",
    username: "wendy.appleseed@outlook.com",
    password: "Microsoft365!",
    website: "https://account.microsoft.com"
  },
  {
    id: 14,
    serviceName: "Adobe",
    username: "wendy.appleseed@adobe.com",
    password: "AdobeCreative789!",
    website: "https://www.adobe.com"
  }
];

function VaultPage() {
  const { user, isAuthenticated, loading } = useAuth();
  const [entries, setEntries] = useState([]);
  const [selectedEntryId, setSelectedEntryId] = useState(1);

  useEffect(() => {
    // Simulate loading
    setEntries(mockEntries);
  }, []);

  if (loading) {
    return <div>Loading...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }

  return (
    <div className="vault-container">
      <div className="vault-topbar">
        <button> + Add Entry </button>
      </div>
      <div className="vault-content">
        <div className="vault-sidebar">
          {entries.map(entry => (
            <EntryItem
              key={entry.id}
              entry={entry}
              isSelected={selectedEntryId === entry.id}
              onClick={() => setSelectedEntryId(entry.id)}
            />
          ))}
        </div>
        <div className="vault-details">
          <EntryDetails 
            selectedEntry={entries.find(entry => entry.id === selectedEntryId)}
          />
        </div>
      </div>
    </div>
  );
}

export default VaultPage;
