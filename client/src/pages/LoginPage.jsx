import LoginForm from '../components/LoginForm'

function LoginPage() {
  return (
    <div style={{
        maxWidth: 'flex',
        margin: '0 auto'
    }}>
      <div style={{
        background: 'white',
        padding: '2.5rem',
        borderRadius: '12px',
        boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
      }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{
            width: '64px',
            height: '64px',
            background: '#007bff',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1rem',
            color: 'white',
            fontSize: '1.5rem'
          }}>
            🔒
          </div>
          <h2 style={{ marginBottom: '0.5rem', color: '#333' }}>Sign In</h2>
          <p style={{ color: '#666' }}>Access your encrypted password vault</p>
        </div>
        
        <LoginForm />
        
        <div style={{
          marginTop: '2rem',
          paddingTop: '1.5rem',
          borderTop: '1px solid #e0e0e0',
          textAlign: 'center'
        }}>
          <p style={{ color: '#666', marginBottom: '1rem' }}>
            Don't have an account?{' '}
            <a 
              href="/register" 
              style={{
                color: '#007bff',
                textDecoration: 'none',
                fontWeight: '500'
              }}
            >
              Create one
            </a>
          </p>
          <p style={{ 
            fontSize: '0.8rem', 
            color: '#999',
            lineHeight: '1.5'
          }}>
            By signing in, you agree to our Terms of Service and Privacy Policy.
            Your data is encrypted client-side and remains private.
          </p>
        </div>
      </div>
    </div>
  )
}

export default LoginPage