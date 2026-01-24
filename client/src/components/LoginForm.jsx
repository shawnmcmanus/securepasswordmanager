import { useState } from 'react'

function LoginForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    
    // Simulate API call
    setTimeout(() => {
      alert(`Login attempt for: ${email}\n\nIn a real app, this would authenticate with the backend.`)
      setLoading(false)
    }, 1000)
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div>
        <label style={{ 
          display: 'block', 
          marginBottom: '0.5rem', 
          fontWeight: '500',
          color: '#555'
        }}>
          Email Address
        </label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          style={{
            width: '100%',
            padding: '0.875rem',
            border: '1px solid #ddd',
            borderRadius: '6px',
            fontSize: '1rem',
            transition: 'border-color 0.2s'
          }}
          placeholder="you@example.com"
          onFocus={(e) => e.target.style.borderColor = '#007bff'}
          onBlur={(e) => e.target.style.borderColor = '#ddd'}
        />
      </div>

      <div>
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between',
          marginBottom: '0.5rem' 
        }}>
          <label style={{ 
            fontWeight: '500',
            color: '#555'
          }}>
            Password
          </label>
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            style={{
              background: 'none',
              border: 'none',
              color: '#007bff',
              cursor: 'pointer',
              fontSize: '0.9rem'
            }}
          >
            {showPassword ? 'Hide' : 'Show'}
          </button>
        </div>
        <div style={{ position: 'relative' }}>
          <input
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={{
              width: '100%',
              padding: '0.875rem',
              border: '1px solid #ddd',
              borderRadius: '6px',
              fontSize: '1rem',
              transition: 'border-color 0.2s'
            }}
            placeholder="Enter your password"
            onFocus={(e) => e.target.style.borderColor = '#007bff'}
            onBlur={(e) => e.target.style.borderColor = '#ddd'}
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        style={{
          background: loading ? '#6c757d' : '#007bff',
          color: 'white',
          padding: '1rem',
          border: 'none',
          borderRadius: '6px',
          fontSize: '1rem',
          cursor: loading ? 'not-allowed' : 'pointer',
          fontWeight: '600',
          transition: 'background-color 0.2s',
          marginTop: '0.5rem'
        }}
        onMouseOver={(e) => !loading && (e.target.style.background = '#0056b3')}
        onMouseOut={(e) => !loading && (e.target.style.background = '#007bff')}
      >
        {loading ? (
          <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
            <span>Signing in...</span>
          </span>
        ) : 'Sign In'}
      </button>
    </form>
  )
}

export default LoginForm