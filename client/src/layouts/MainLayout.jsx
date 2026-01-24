import { Link } from 'react-router-dom'

function MainLayout({ children }) {
  return (
    <div style={{ 
      minHeight: '100vh',
      background: '#f5f5f5'
    }}>
      {/* Header */}
      <header style={{
        background: 'white',
        padding: '1rem 2rem',
        borderBottom: '1px solid #e0e0e0',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        boxShadow: '0 2px 10px rgba(0,0,0,0.1)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div style={{
            width: '32px',
            height: '32px',
            background: '#007bff',
            borderRadius: '6px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            fontWeight: 'bold'
          }}>
            🔒
          </div>
          <h1 style={{ margin: 0, fontSize: '1.5rem' }}>Secure Vault</h1>
        </div>
        
        <nav>
          <Link 
            to="/" 
            style={{
              marginRight: '1rem',
              textDecoration: 'none',
              color: '#333',
              padding: '0.5rem 1rem',
              borderRadius: '4px'
            }}
          >
            Home
          </Link>
          <Link 
            to="/login" 
            style={{
              marginRight: '1rem',
              textDecoration: 'none',
              color: '#333',
              padding: '0.5rem 1rem',
              borderRadius: '4px'
            }}
          >
            Login
          </Link>
          <Link 
            to="/register" 
            style={{
              textDecoration: 'none',
              color: '#333',
              padding: '0.5rem 1rem',
              borderRadius: '4px'
            }}
          >
            Register
          </Link>
        </nav>
      </header>

      {/* Main Content */}
      <main style={{
        padding: '2rem',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        margin: '0 auto'
      }}>
        {children}
      </main>

      {/* Footer */}
      <footer style={{
        background: 'white',
        padding: '1rem 2rem',
        borderTop: '1px solid #e0e0e0',
        textAlign: 'center',
        color: '#666',
        fontSize: '0.9rem'
      }}>
        <p>Secure Password Manager &copy; {new Date().getFullYear()}</p>
        <p style={{ marginTop: '0.5rem', fontSize: '0.8rem' }}>
          All encryption happens client-side. Your data remains private.
        </p>
      </footer>
    </div>
  )
}

export default MainLayout