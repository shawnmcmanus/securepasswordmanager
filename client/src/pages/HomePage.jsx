function HomePage() {
  return (
    <div>
      <div style={{
        background: 'white',
        padding: '2rem',
        borderRadius: '12px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
        marginBottom: '2rem'
      }}>
        <h2 style={{ marginBottom: '1rem', color: '#333' }}>Welcome to Secure Vault</h2>
        <p style={{ color: '#666', lineHeight: '1.6', marginBottom: '1rem' }}>
          A secure, encrypted password manager that keeps your passwords safe.
          All encryption happens in your browser - we never see your master password or unencrypted data.
        </p>
        
        <div style={{
          display: 'flex',
          gap: '1rem',
          marginTop: '2rem'
        }}>
          <div style={{
            flex: 1,
            padding: '1.5rem',
            background: '#f8f9fa',
            borderRadius: '8px',
            borderLeft: '4px solid #007bff'
          }}>
            <h3 style={{ marginBottom: '0.5rem', color: '#333' }}>🔒 End-to-End Encryption</h3>
            <p style={{ color: '#666', fontSize: '0.9rem' }}>
              Your passwords are encrypted on your device before being sent to our servers.
            </p>
          </div>
          
          <div style={{
            flex: 1,
            padding: '1.5rem',
            background: '#f8f9fa',
            borderRadius: '8px',
            borderLeft: '4px solid #28a745'
          }}>
            <h3 style={{ marginBottom: '0.5rem', color: '#333' }}>🌐 Cross-Platform</h3>
            <p style={{ color: '#666', fontSize: '0.9rem' }}>
              Access your passwords from any device with a web browser.
            </p>
          </div>
          
          <div style={{
            flex: 1,
            padding: '1.5rem',
            background: '#f8f9fa',
            borderRadius: '8px',
            borderLeft: '4px solid #ffc107'
          }}>
            <h3 style={{ marginBottom: '0.5rem', color: '#333' }}>⚡ Fast & Simple</h3>
            <p style={{ color: '#666', fontSize: '0.9rem' }}>
              Easy to use interface with quick access to your most used passwords.
            </p>
          </div>
        </div>
      </div>
      
      <div style={{
        background: 'white',
        padding: '2rem',
        borderRadius: '12px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
      }}>
        <h3 style={{ marginBottom: '1rem', color: '#333' }}>Getting Started</h3>
        <ol style={{ 
          paddingLeft: '1.5rem',
          color: '#666',
          lineHeight: '1.8'
        }}>
          <li>Create an account with your email</li>
          <li>Choose a strong master password</li>
          <li>Start adding your passwords to the encrypted vault</li>
          <li>Access your passwords from any device</li>
        </ol>
        
        <div style={{ marginTop: '2rem', textAlign: 'center' }}>
          <a 
            href="/register" 
            style={{
              display: 'inline-block',
              background: '#007bff',
              color: 'white',
              padding: '0.75rem 2rem',
              borderRadius: '6px',
              textDecoration: 'none',
              fontWeight: '500',
              fontSize: '1.1rem'
            }}
          >
            Get Started Free
          </a>
        </div>
      </div>
    </div>
  )
}

export default HomePage