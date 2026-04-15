// components/ProfilModal.jsx
import { useState, useEffect } from 'react'

const ROLE_COLORS = {
  admin:       { bg: '#fef9c3', color: '#854d0e', icon: '👑' },
  superviseur: { bg: '#dcfce7', color: '#166534', icon: '👤' },
  controleur:  { bg: '#dbeafe', color: '#1e40af', icon: '🔹' },
  agent:       { bg: '#f3e8ff', color: '#6b21a8', icon: '🟢' },
}

export default function ProfilModal({ utilisateur, hierarchie, onClose, onLogout }) {
  const [profil, setProfil]   = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`http://localhost:8000/api/profil/${utilisateur.nom}`)
      .then(r => r.json())
      .then(setProfil)
      .finally(() => setLoading(false))
  }, [utilisateur.nom])

  const rc = ROLE_COLORS[utilisateur.role] || ROLE_COLORS.agent

  return (
    /* Overlay */
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0,
        background: 'rgba(0,0,0,0.45)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        zIndex: 1000, padding: 16,
      }}
    >
      {/* Carte modale */}
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: 'white', borderRadius: 16,
          padding: '32px 28px', width: '100%', maxWidth: 420,
          boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
          animation: 'fadeIn 0.2s ease',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            {/* Avatar */}
            <div style={{
              width: 56, height: 56,
              background: 'linear-gradient(135deg, #003087, #0066cc)',
              borderRadius: 14,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 24, boxShadow: '0 4px 12px rgba(0,48,135,0.25)',
            }}>
              {rc.icon}
            </div>
            <div>
              <div style={{ fontSize: 20, fontWeight: 700, color: '#1e293b' }}>
                {utilisateur.nom}
              </div>
              <span style={{
                display: 'inline-block', marginTop: 4,
                padding: '3px 10px', borderRadius: 20,
                background: rc.bg, color: rc.color,
                fontSize: 12, fontWeight: 600,
                textTransform: 'uppercase', letterSpacing: '0.05em',
              }}>
                {utilisateur.role}
              </span>
            </div>
          </div>
          <button onClick={onClose} style={{
            background: 'none', border: 'none',
            cursor: 'pointer', color: '#94a3b8',
            fontSize: 20, lineHeight: 1, padding: 4,
          }}>✕</button>
        </div>

        {/* Informations */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '20px 0', color: '#64748b' }}>
            Chargement...
          </div>
        ) : profil ? (
          <div style={{ marginBottom: 24 }}>

            {/* Infos principales */}
            <div style={{
              background: '#f8fafc', borderRadius: 10,
              padding: '14px 16px', marginBottom: 14,
            }}>
              <InfoRow label="Workspace" value={profil.workspace} />
              <InfoRow label="Rôle" value={profil.role} />

              {utilisateur.role === 'superviseur' && (
                <>
                  <InfoRow label="Nb contrôleurs" value={profil.nb_controleurs} />
                  <InfoRow label="Nb agents" value={profil.nb_agents} />
                  <InfoRow label="Contrôleurs" value={(profil.controleurs||[]).join(', ')} />
                </>
              )}

              {utilisateur.role === 'controleur' && (
                <>
                  <InfoRow label="Superviseur" value={profil.superviseur} />
                  <InfoRow label="Nb agents" value={profil.nb_agents} />
                  <InfoRow label="Agents" value={(profil.agents||[]).join(', ')} />
                </>
              )}

              {utilisateur.role === 'agent' && (
                <>
                  <InfoRow label="Contrôleur" value={profil.controleur} />
                  <InfoRow label="Superviseur" value={profil.superviseur} />
                </>
              )}

              {utilisateur.role === 'admin' && (
                <InfoRow label="Accès" value="Vue globale — toutes les équipes" />
              )}
            </div>

            {/* Note */}
            <div style={{
              padding: '10px 14px', borderRadius: 8,
              background: '#eff6ff', border: '1px solid #bfdbfe',
              fontSize: 12, color: '#1e40af', lineHeight: 1.6,
            }}>
              Vos identifiants Survey Solutions sont utilisés pour l'authentification.
              Pour modifier votre mot de passe, connectez-vous à l'interface HQ.
            </div>
          </div>
        ) : null}

        {/* Actions */}
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={onClose} style={{
            flex: 1, padding: '11px',
            background: '#f1f5f9', color: '#475569',
            border: 'none', borderRadius: 10,
            cursor: 'pointer', fontSize: 14, fontWeight: 600,
          }}>Fermer</button>
          <button onClick={() => { onLogout(); onClose() }} style={{
            flex: 1, padding: '11px',
            background: '#fee2e2', color: '#991b1b',
            border: 'none', borderRadius: 10,
            cursor: 'pointer', fontSize: 14, fontWeight: 600,
          }}>
            ⏏ Se déconnecter
          </button>
        </div>
      </div>
    </div>
  )
}

function InfoRow({ label, value }) {
  return (
    <div style={{
      display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
      padding: '6px 0', borderBottom: '1px solid #f1f5f9',
      fontSize: 13,
    }}>
      <span style={{ color: '#64748b', fontWeight: 500, flexShrink: 0, marginRight: 12 }}>
        {label}
      </span>
      <span style={{ color: '#1e293b', fontWeight: 600, textAlign: 'right', wordBreak: 'break-word' }}>
        {value ?? '—'}
      </span>
    </div>
  )
}
