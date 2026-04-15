// components/LoginPage.jsx
import { useState } from 'react'
import { login } from '../services/api'
import logoISSEA from '../assets/logo-issea.jpg' 

export default function LoginPage({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState('')
  const [showPass, setShowPass] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!username.trim() || !password.trim()) {
      setError('Veuillez renseigner votre identifiant et mot de passe')
      return
    }
    setLoading(true)
    setError('')
    try {
      const result = await login(username.trim(), password.trim())
      onLogin(result)
    } catch (err) {
      setError(err.message || 'Connexion échouée')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'white',            /* ← fond blanc comme demandé */
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px 16px',
      fontFamily: "'Segoe UI', system-ui, sans-serif",
    }}>

      {/* Carte centrale */}
      <div style={{
        width: '100%',
        maxWidth: 420,
        borderRadius: 20,
        overflow: 'hidden',
        boxShadow: '0 20px 60px rgba(0,0,0,0.12)',
        border: '1px solid #e2e8f0',
      }}>

        {/* ── Partie haute verte avec le logo ── */}
        <div style={{
          background: 'linear-gradient(160deg, #1a3d12 0%, #2D6A27 100%)',
          padding: '36px 32px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}>

          {/* Logo ISSEA — import direct, toujours visible */}
          <img
            src={logoISSEA}
            alt="Logo ISSEA"
            style={{
              width: 120,
              height: 120,
              objectFit: 'contain',
              borderRadius: 16,
              background: 'white',
              padding: 8,
              boxShadow: '0 6px 24px rgba(0,0,0,0.3)',
              marginBottom: 16,
            }}
          />

          <h1 style={{
            fontSize: 22, fontWeight: 800,
            color: 'white', margin: 0,
            letterSpacing: '-0.3px',
            textAlign: 'center',
          }}>
            ISSEA
          </h1>
          <p style={{
            fontSize: 12,
            color: 'rgba(255,255,255,0.75)',
            textAlign: 'center',
            lineHeight: 1.5,
            margin: '6px 0 0',
          }}>
            Institut Sous-régional de Statistique<br/>
            et d'Économie Appliquée
          </p>
          <div style={{
            marginTop: 14,
            padding: '5px 16px',
            background: 'rgba(255,255,255,0.15)',
            borderRadius: 20,
            border: '1px solid rgba(255,255,255,0.25)',
            fontSize: 11,
            color: '#FFD700',
            fontWeight: 600,
            textAlign: 'center',
          }}>
            Tableau de bord — Qualité de l'air et santé des ménages à Yaoundé
          </div>
        </div>

        {/* ── Partie basse blanche avec formulaire ── */}
        <div style={{
          background: 'white',
          padding: '32px 36px 28px',
        }}>

          <h2 style={{
            fontSize: 18, fontWeight: 700,
            color: '#1e293b', margin: '0 0 4px',
            textAlign: 'center',
          }}>
            Connexion
          </h2>

          <form onSubmit={handleSubmit}>

            {/* Identifiant */}
            <div style={{ marginBottom: 14 }}>
              <label style={{
                display: 'block', fontSize: 13, fontWeight: 600,
                color: '#374151', marginBottom: 6,
              }}>
                Identifiant
              </label>
              <input
                type="text"
                value={username}
                onChange={e => { setUsername(e.target.value); setError('') }}
                placeholder="ex: SUP201, CTR201, AGT2005"
                autoComplete="username"
                style={{
                  width: '100%', padding: '11px 14px',
                  border: `2px solid ${error ? '#ef4444' : '#e2e8f0'}`,
                  borderRadius: 10, fontSize: 14,
                  outline: 'none', transition: 'border-color 0.15s',
                  boxSizing: 'border-box',
                }}
                onFocus={e => e.target.style.borderColor = '#2D6A27'}
                onBlur={e => e.target.style.borderColor = error ? '#ef4444' : '#e2e8f0'}
              />
            </div>

            {/* Mot de passe */}
            <div style={{ marginBottom: 20 }}>
              <label style={{
                display: 'block', fontSize: 13, fontWeight: 600,
                color: '#374151', marginBottom: 6,
              }}>
                Mot de passe
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={e => { setPassword(e.target.value); setError('') }}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  style={{
                    width: '100%', padding: '11px 44px 11px 14px',
                    border: `2px solid ${error ? '#ef4444' : '#e2e8f0'}`,
                    borderRadius: 10, fontSize: 14,
                    outline: 'none', transition: 'border-color 0.15s',
                    boxSizing: 'border-box',
                  }}
                  onFocus={e => e.target.style.borderColor = '#2D6A27'}
                  onBlur={e => e.target.style.borderColor = error ? '#ef4444' : '#e2e8f0'}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(s => !s)}
                  style={{
                    position: 'absolute', right: 12, top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none', border: 'none',
                    cursor: 'pointer', color: '#94a3b8', fontSize: 16,
                  }}
                >
                  {showPass ? '🙈' : '👁'}
                </button>
              </div>
            </div>

            {/* Erreur */}
            {error && (
              <div style={{
                padding: '10px 14px', borderRadius: 8,
                background: '#fee2e2', color: '#991b1b',
                fontSize: 13, marginBottom: 16,
                display: 'flex', alignItems: 'center', gap: 8,
              }}>
                <span>⚠</span> {error}
              </div>
            )}

            {/* Bouton connexion */}
            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%', padding: '13px',
                background: loading ? '#94a3b8' : '#2D6A27',
                color: 'white', border: 'none',
                borderRadius: 10, fontSize: 15, fontWeight: 600,
                cursor: loading ? 'not-allowed' : 'pointer',
                transition: 'background 0.15s',
                display: 'flex', alignItems: 'center',
                justifyContent: 'center', gap: 8,
              }}
              onMouseEnter={e => { if (!loading) e.currentTarget.style.background = '#1a3d12' }}
              onMouseLeave={e => { if (!loading) e.currentTarget.style.background = '#2D6A27' }}
            >
              {loading ? (
                <>
                  <span style={{
                    width: 16, height: 16,
                    border: '2px solid rgba(255,255,255,0.3)',
                    borderTopColor: 'white', borderRadius: '50%',
                    animation: 'spin 0.7s linear infinite',
                    display: 'inline-block',
                  }} />
                  Connexion en cours...
                </>
              ) : 'Se connecter'}
            </button>

          </form>

          {/* Info */}
          <div style={{
            marginTop: 18, padding: '10px 14px',
            background: '#f0fdf4', borderRadius: 8,
            fontSize: 12, color: '#64748b', lineHeight: 1.6,
            border: '1px solid #bbf7d0',
          }}>
            Utilisez vos identifiants Survey Solutions.<br/>
            Le tableau de bord s'adapte selon votre rôle.
          </div>

          {/* Footer */}
          <div style={{
            marginTop: 18, fontSize: 11,
            color: '#94a3b8', textAlign: 'center',
          }}>
            © jocko2026 · ISSEA · Yaoundé, Cameroun
          </div>

        </div>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
    </div>
  )
}
