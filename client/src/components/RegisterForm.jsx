import { useState } from 'react'

function RegisterForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (password !== confirmPassword) {
      alert('Passwords do not match!')
      return
    }
    
    if (password.length < 8) {
      alert('Password must be at least 8 characters long')
      return
    }
    
    setLoading(true)
    
    // Simulate API call
    setTimeout(() => {
      alert(`Registration attempt for: ${email}\n\nIn a real app, this would create a new account.`)
      setLoading(false)
    }, 1000)
  }

  const calculatePasswordStrength = (pass) => {
    let score = 0
    if (pass.length >= 8) score += 1
    if (pass.length >= 12) score += 1
    if (/[a-z]/.test(pass)) score += 1
    if (/[A-Z]/.test(pass)) score += 1
    if (/[0-9]/.test(pass)) score += 1
    if (/[^a-zA-Z0-9]/.test(pass)) score += 1
    return Math.min(score, 6)
  }

  const passwordStrength = calculatePasswordStrength(password)
  const getStrengthColor = () => {
    if (passwordStrength < 3) return '#dc3545'
    if (passwordStrength < 5) return '#ffc107'
    return '#28a745'
  }

  const getStrengthText = () => {
    if (passwordStrength < 3) return 'Weak'
    if (passwordStrength < 5) return 'Good'
    return 'Strong'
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
        <label style={{ 
          display: 'block', 
          marginBottom: '0.5rem', 
          fontWeight: '500',
          color: '#555'
        }}>
          Password
        </label>
        <div style={{ position: 'relative', marginBottom: '0.5rem' }}>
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
            placeholder="Create a strong password"
            onFocus={(e) => e.target.style.borderColor = '#007bff'}
            onBlur={(e) => e.target.style.borderColor = '#ddd'}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            style={{
              position: 'absolute',
              right: '0.75rem',
              top: '50%',
              transform: 'translateY(-50%)',
              background: 'none',
              border: 'none',
              color: '#0a6c30ff',
              cursor: 'pointer'
            }}
          >
            {showPassword ? 'Hide' : 'Show'}
          </button>
        </div>
        
        {password && (
          <div style={{ marginTop: '0.75rem' }}>
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between',
              marginBottom: '0.25rem'
            }}>
              <span style={{ fontSize: '0.85rem', color: '#666' }}>Strength:</span>
              <span style={{ 
                fontSize: '0.85rem', 
                fontWeight: '500',
                color: getStrengthColor()
              }}>
                {getStrengthText()}
              </span>
            </div>
            <div style={{
              height: '4px',
              background: '#e9ecef',
              borderRadius: '2px',
              overflow: 'hidden'
            }}>
              <div style={{
                width: `${(passwordStrength / 6) * 100}%`,
                height: '100%',
                background: getStrengthColor(),
                transition: 'width 0.3s ease'
              }} />
            </div>
          </div>
        )}
      </div>

      <div>
        <label style={{ 
          display: 'block', 
          marginBottom: '0.5rem', 
          fontWeight: '500',
          color: '#555'
        }}>
          Confirm Password
        </label>
        <input
          type={showPassword ? 'text' : 'password'}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
          style={{
            width: '100%',
            padding: '0.875rem',
            border: '1px solid #ddd',
            borderRadius: '6px',
            fontSize: '1rem',
            transition: 'border-color 0.2s'
          }}
          placeholder="Re-enter your password"
          onFocus={(e) => e.target.style.borderColor = '#007bff'}
          onBlur={(e) => e.target.style.borderColor = '#ddd'}
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        style={{
          background: loading ? '#6c757d' : '#28a745',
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
        onMouseOver={(e) => !loading && (e.target.style.background = '#218838')}
        onMouseOut={(e) => !loading && (e.target.style.background = '#28a745')}
      >
        {loading ? 'Creating Account...' : 'Create Account'}
      </button>
    </form>
  )
}

export default RegisterForm