import { useState } from "react";
import "../styles/FaqPage.css";

function fuzzyMatch(query, text) {
  const words = query.toLowerCase().trim().split(/\s+/);
  const t = text.toLowerCase();
  return words.every((word) => t.includes(word));
}

const faqs = [
  {
    section: "Getting Started",
    id: "getting-started",
    items: [
      {
        q: "How do I create an account?",
        a: 'Click "Get Started For Free" on the home page or navigate to the Register page. Enter your email address and choose a strong master password. Your master password is the key to all your data — it is never sent to our servers.',
      },
      {
        q: "What is the master password?",
        a: "Your master password is used to derive the encryption key that protects all your vault entries. Choose something long and memorable that you don't use anywhere else. If you forget it, there is currently no recovery option, so keep it safe.",
      },
      {
        q: "How do I log in?",
        a: "Go to the Login page, enter your email and master password. If you have Multi-Factor Authentication (MFA) enabled, you will also be prompted for your authenticator code.",
      },
      {
        q: "How do I set up multi-factor authentication (MFA)?",
        instructions: [
          "Install or open the Google Authenticator app.",
          'Tap "Get Started" and log in with your Google account (optional).',
          'Add a new account by tapping "+" and choosing "Scan a QR Code".',
          "Use your camera to scan the QR code on the second page of the registration form.",
          "Enter the 6-digit code from the app to complete setup.",
        ],
      },
    ],
  },
  {
    section: "Using the Vault",
    id: "vault",
    items: [
      {
        q: "How do I add a new password entry?",
        a: 'Once logged in, open the Vault page and click the "+ Add Entry" button. Fill in the service name, username, and password fields. The website URL field is optional. Click Save to encrypt and store the entry.',
      },
      {
        q: "How do I edit or delete an entry?",
        a: "Select an entry from the sidebar to view its details. Use the Edit button to update any field, or the Delete button to permanently remove the entry. Deleted entries cannot be recovered.",
      },
      {
        q: "Can I see my saved password?",
        a: 'Yes. When adding or editing an entry, click the "Show" button next to the password field to reveal the stored password in plain text.',
      },
    ],
  },
  {
    section: "Password Generator",
    id: "password-generator",
    items: [
      {
        q: "Does Secure Vault suggest strong passwords?",
        a: "Yes. When you open the Add Entry form, the built-in Password Generator opens automatically and instantly suggests a strong password for you.",
      },
      {
        q: "How do I customise the generated password?",
        a: "Use the length slider to choose a password length between 8 and 40 characters. Toggle the character-set buttons to include or exclude uppercase letters (A–Z), lowercase letters (a–z), numbers (0–9), and special characters (!@#). The generator updates the suggestion as soon as you change a setting.",
      },
      {
        q: "How do I use the generated password?",
        a: 'Click "Use This Password" to fill the generated password directly into the password field. You can also click "Copy" to copy it to your clipboard, or "↻ Regenerate" to get a fresh suggestion without changing your settings.',
      },
      {
        q: "Can I type my own password instead?",
        a: 'Yes. You can dismiss the generator by clicking "Hide generator" and type your own password manually. A colour-coded strength bar will appear below the field showing Weak, Fair, Good, or Strong as you type.',
      },
      {
        q: "How secure is the generated password?",
        a: "Passwords are generated using the browser's Web Crypto API (crypto.getRandomValues), which provides cryptographically secure randomness. At the default settings (20 characters, all character types enabled), generated passwords are rated Strong.",
      },
    ],
  },
  {
    section: "Security",
    id: "security",
    items: [
      {
        q: "How is my data encrypted?",
        a: "All encryption and decryption happens in your browser using AES-256. Your master password is used to derive an encryption key locally — the unencrypted key and your raw password are never transmitted to our servers.",
      },
      {
        q: "Can Secure Vault see my passwords?",
        a: "No. We operate a zero-knowledge model. The server only stores ciphertext. Without your master password, no one — including us — can read your vault data.",
      },
      {
        q: "Is my connection to the server secure?",
        a: "All traffic between your browser and the server is sent over HTTPS, protecting your data in transit.",
      },
    ],
  },
];

function FaqPage() {
  const [query, setQuery] = useState("");

  const filtered = faqs
    .map(({ section, id, items }) => ({
      section,
      id,
      items: query.trim()
        ? items.filter(
            ({ q, a = "", instructions = [] }) =>
              fuzzyMatch(query.trim(), q) ||
              fuzzyMatch(query.trim(), a) ||
              fuzzyMatch(query.trim(), instructions.join(" ")),
          )
        : items,
    }))
    .filter(({ items }) => items.length > 0);

  const isSearching = query.trim().length > 0;

  return (
    <div className="faq-page">
      {/* Hero */}
      <section className="faq-hero card">
        <h2>Help & Documentation</h2>
        <p className="faq-hero-text">
          Everything you need to know about using Secure Vault.
        </p>
        <div className="faq-search-wrapper">
          <span className="faq-search-icon">🔍</span>
          <input
            type="text"
            className="faq-search"
            placeholder="Search questions…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {isSearching && (
            <button
              className="faq-search-clear"
              onClick={() => setQuery("")}
              aria-label="Clear search"
            >
              ✕
            </button>
          )}
        </div>
      </section>

      {/* No results */}
      {isSearching && filtered.length === 0 && (
        <div className="faq-no-results card">
          No questions match <strong>"{query}"</strong>. Try different keywords.
        </div>
      )}

      {/* Sections */}
      {filtered.map(({ section, id, items }) => (
        <section key={id} id={id} className="faq-section card">
          <h3 className="faq-section-title">{section}</h3>
          <div className="faq-list">
            {items.map(({ q, a, instructions }) => (
              <details
                key={q}
                className="faq-item"
                open={isSearching || undefined}
              >
                <summary className="faq-question">{q}</summary>
                {a && <p className="faq-answer">{a}</p>}
                {instructions && (
                  <ol className="faq-instructions">
                    {instructions.map((step, index) => (
                      <li key={index}>{step}</li>
                    ))}
                  </ol>
                )}
              </details>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export default FaqPage;
