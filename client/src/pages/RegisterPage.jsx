import RegisterForm from '../components/RegisterForm'

function RegisterPage() {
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
                background: '#28a745',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1rem',
                color: 'white',
                fontSize: '1.5rem'
            }}>
                ✨
            </div>
            <h2 style={{ marginBottom: '0.5rem', color: '#333' }}>Create Account</h2>
            <p style={{ color: '#666' }}>Join Secure Vault to protect your passwords</p>
            </div>
            
            <RegisterForm />
            
            <div style={{
            marginTop: '2rem',
            paddingTop: '1.5rem',
            borderTop: '1px solid #e0e0e0',
            textAlign: 'center'
            }}>
            <p style={{ color: '#666', marginBottom: '1rem' }}>
                Already have an account?{' '}
                <a 
                href="/login" 
                style={{
                    color: '#007bff',
                    textDecoration: 'none',
                    fontWeight: '500'
                }}
                >
                Sign in
                </a>
            </p>
            <p style={{ 
                fontSize: '0.8rem', 
                color: '#999',
                lineHeight: '1.5'
            }}>
                Your master password encrypts all your data locally.
                We never store or transmit your unencrypted passwords.
            </p>
            </div>
        </div>
        </div>
  )
}

export default RegisterPage