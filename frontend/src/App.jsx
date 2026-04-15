import { useState, useEffect } from 'react'
import logoISSEA      from './assets/logo-issea.jpg'
import LoginPage       from './components/LoginPage'
import Sidebar         from './components/Sidebar'
import ProfilModal     from './components/ProfilModal'
import PageAvancement  from './pages/PageAvancement'
import PageQualite     from './pages/PageQualite'
import PagePerformance from './pages/PagePerformance'
import PageOperations  from './pages/PageOperations'
import { getResume, getHierarchie } from './services/api'

function ISSEAMini() {
  return (
    <img
      src={logoISSEA}
      alt="ISSEA"
      style={{ width:50, height:50, objectFit:'contain', borderRadius:5 }}
    />
  )
}

const ROLE_ICONS = { admin:'👤', superviseur:'👤', controleur:'👤', agent:'👤' }

function readStorage(key, fallback) {
  try {
    const v = localStorage.getItem(key)
    return v ? JSON.parse(v) : fallback
  } catch { return fallback }
}

export default function App() {
  const [page, setPage]           = useState('avancement')
  const [sidebarOpen, setSidebar] = useState(true)   // ← contrôle la sidebar

  const [utilisateur, setUtilisateur] = useState(() =>
    readStorage('dashboard_user', null)
  )
  const [filtre, setFiltre] = useState(() =>
    readStorage('dashboard_filtre', { superviseur:null, controleur:null, agent:null })
  )

  const [resume, setResume]         = useState(null)
  const [hierarchie, setHierarchie] = useState(null)
  const [showProfil, setShowProfil] = useState(false)
  const [error, setError]           = useState(null)

  useEffect(() => {
    getHierarchie()
      .then(setHierarchie)
      .catch(() => setError('Backend inaccessible — vérifie que FastAPI tourne sur le port 8000'))
  }, [])

  useEffect(() => {
    if (!utilisateur) return
    getResume(filtre).then(setResume).catch(console.error)
  }, [filtre, utilisateur])

  const handleLogin = (result) => {
    const user = { nom: result.username, role: result.role }
    const f    = result.filtre
    setUtilisateur(user)
    setFiltre(f)
    localStorage.setItem('dashboard_user',   JSON.stringify(user))
    localStorage.setItem('dashboard_filtre', JSON.stringify(f))
  }

  const handleLogout = () => {
    setUtilisateur(null)
    setResume(null)
    setFiltre({ superviseur:null, controleur:null, agent:null })
    setShowProfil(false)
    localStorage.removeItem('dashboard_user')
    localStorage.removeItem('dashboard_filtre')
  }

  const peutFiltrer = utilisateur?.role === 'admin'

  const applyFiltre = (newFiltre) => {
    setFiltre(newFiltre)
    localStorage.setItem('dashboard_filtre', JSON.stringify(newFiltre))
  }

  const selectSuperviseur = (sup) =>
    applyFiltre({ superviseur:sup, controleur:null, agent:null })

  const selectControleur = (ctr) => {
    const sup = hierarchie?.ctr_sup?.[ctr] || null
    applyFiltre({ superviseur:sup, controleur:ctr, agent:null })
  }

  const selectAgent = (agt) => {
    const ctr = hierarchie?.agent_ctr?.[agt] || null
    const sup = ctr ? (hierarchie?.ctr_sup?.[ctr] || null) : null
    applyFiltre({ superviseur:sup, controleur:ctr, agent:agt })
  }

  const clearFiltre = () => {
    if (utilisateur?.role === 'admin')
      applyFiltre({ superviseur:null, controleur:null, agent:null })
    else if (utilisateur?.role === 'superviseur')
      applyFiltre({ superviseur:utilisateur.nom, controleur:null, agent:null })
    else if (utilisateur?.role === 'controleur') {
      const sup = hierarchie?.ctr_sup?.[utilisateur.nom] || null
      applyFiltre({ superviseur:sup, controleur:utilisateur.nom, agent:null })
    }
  }

  // ── Erreur backend ─────────────────────────────────────────
  if (error) return (
    <div style={{
      minHeight:'100vh', display:'flex', alignItems:'center',
      justifyContent:'center', flexDirection:'column', gap:16, padding:24,
      background:'#f0f4f8', fontFamily:'Segoe UI, sans-serif',
    }}>
      <div style={{
        width:56, height:100, background:'#ef4444', borderRadius:'50%',
        display:'flex', alignItems:'center', justifyContent:'center',
        color:'white', fontSize:26, fontWeight:700,
      }}>!</div>
      <h2 style={{ fontSize:20, color:'#1e293b' }}>Erreur de connexion</h2>
      <p style={{ color:'#64748b', textAlign:'center', maxWidth:400, fontSize:15 }}>
        {error}
      </p>
      <button onClick={() => window.location.reload()} style={{
        padding:'10px 24px', background:'#003087', color:'white',
        border:'none', borderRadius:10, cursor:'pointer', fontSize:15, fontWeight:600,
      }}>Réessayer</button>
    </div>
  )

  // ── Login ──────────────────────────────────────────────────
  if (!utilisateur) return <LoginPage onLogin={handleLogin} />

  // ── Dashboard ──────────────────────────────────────────────
  const pageProps = { filtre }
  const pages = {
    avancement:  <PageAvancement  key={`av-${JSON.stringify(filtre)}`} {...pageProps} />,
    qualite:     <PageQualite     key={`qu-${JSON.stringify(filtre)}`} {...pageProps} />,
    performance: <PagePerformance key={`pe-${JSON.stringify(filtre)}`} {...pageProps} />,
    operations:  <PageOperations  key={`op-${JSON.stringify(filtre)}`} {...pageProps} />,
  }

  return (
    <div style={{
      display:'flex', height:'100vh', overflow:'hidden',
      fontFamily:'Segoe UI, sans-serif',
    }}>

      {/* ── Sidebar ── */}
      <Sidebar
        open={sidebarOpen}
        onToggle={() => setSidebar(o => !o)}
        page={page}
        onNav={setPage}
        resume={resume}
        hierarchie={hierarchie}
        filtre={filtre}
        utilisateur={utilisateur}
        peutFiltrer={peutFiltrer}
        onSelectSuperviseur={selectSuperviseur}
        onSelectControleur={selectControleur}
        onSelectAgent={selectAgent}
        onClearFiltre={clearFiltre}
        onLogout={handleLogout}
      />

      {/* ── Contenu principal ── */}
      <main style={{
        flex:1, display:'flex', flexDirection:'column',
        overflow:'hidden', background:'#f0f4f8', minWidth:0,
      }}>

        {/* ─ Topbar ─ */}
        <div style={{
          background:'white',
          borderBottom:'2px solid #003087',
          padding:'0 16px', height:60,
          display:'flex', alignItems:'center', gap:12,
          flexShrink:0,
          boxShadow:'0 2px 8px rgba(0,48,135,0.08)',
        }}>

          {/* Bouton toggle sidebar — hamburger quand fermé, flèche quand ouvert */}
          <button
            onClick={() => setSidebar(o => !o)}
            title={sidebarOpen ? 'Réduire le menu' : 'Afficher le menu'}
            style={{
              background:'none', border:'none', cursor:'pointer',
              color:'#003087', padding:'4px 6px',
              borderRadius:6, flexShrink:0,
              display:'flex', alignItems:'center', justifyContent:'center',
              transition:'all 0.2s',
            }}
          >
            {sidebarOpen ? (
              /* Flèche gauche quand sidebar ouverte */
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                <path d="M15 18l-6-6 6-6" stroke="#003087" strokeWidth="2.2"
                      strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            ) : (
              /* Hamburger 3 barres quand sidebar fermée */
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                <line x1="3" y1="6"  x2="21" y2="6"  stroke="#003087" strokeWidth="2.2" strokeLinecap="round"/>
                <line x1="3" y1="12" x2="21" y2="12" stroke="#003087" strokeWidth="2.2" strokeLinecap="round"/>
                <line x1="3" y1="18" x2="21" y2="18" stroke="#003087" strokeWidth="2.2" strokeLinecap="round"/>
              </svg>
            )}
          </button>

          <ISSEAMini />

          {/* Titre + fil d'ariane */}
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{
              fontSize:16, fontWeight:700, color:'#003087',
              whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis',
            }}>
              Qualité de l'air et santé des ménages à Yaoundé
            </div>
            <div style={{ display:'flex', alignItems:'center', gap:5, fontSize:14, color:'#94a3b8' }}>
              <span style={{ color:filtre.superviseur?'#003087':'#94a3b8', fontWeight:500 }}>
                Vue globale
              </span>
              {filtre.superviseur && (<>
                <span>›</span>
                <span style={{ color:filtre.controleur?'#003087':'#1e293b', fontWeight:500 }}>
                  {filtre.superviseur}
                </span>
              </>)}
              {filtre.controleur && (<>
                <span>›</span>
                <span style={{ color:filtre.agent?'#003087':'#1e293b', fontWeight:500 }}>
                  {filtre.controleur}
                </span>
              </>)}
              {filtre.agent && (<>
                <span>›</span>
                <span style={{ color:'#00843D', fontWeight:600 }}>{filtre.agent}</span>
              </>)}
            </div>
          </div>

          {/* Bouton profil */}
          <button
            onClick={() => setShowProfil(true)}
            style={{
              display:'flex', alignItems:'center', gap:8,
              padding:'6px 14px', background:'#f8fafc',
              borderRadius:20, border:'1px solid #e2e8f0',
              cursor:'pointer', flexShrink:0, transition:'all 0.15s',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.borderColor = '#003087'
              e.currentTarget.style.background  = '#eff6ff'
            }}
            onMouseLeave={e => {
              e.currentTarget.style.borderColor = '#e2e8f0'
              e.currentTarget.style.background  = '#f8fafc'
            }}
          >
            <span style={{ fontSize:16 }}>{ROLE_ICONS[utilisateur.role] || '👤'}</span>
            <div style={{ lineHeight:1.3 }}>
              <div style={{ fontSize:13, fontWeight:700, color:'#1e293b' }}>{utilisateur.nom}</div>
              <div style={{ fontSize:10, color:'#94a3b8', textTransform:'uppercase', letterSpacing:'0.05em' }}>
                {utilisateur.role}
              </div>
            </div>
            <span style={{ fontSize:10, color:'#94a3b8' }}>▾</span>
          </button>
        </div>

        {/* ─ Contenu page ─ */}
        <div style={{ flex:1, overflowY:'auto', padding:20 }}>
          {pages[page]}
        </div>

        {/* ─ Footer ─ */}
        <div style={{
          background:'white',
          borderTop:'1px solid #e2e8f0',
          padding:'8px 20px',
          display:'flex', alignItems:'center', justifyContent:'center',
          flexShrink:0,
        }}>
          <span style={{ fontSize:12, color:'#94a3b8' }}>
            © jocko2026 — ISSEA · Yaoundé, Cameroun
          </span>
        </div>

      </main>

      {/* ─ Modal Profil ─ */}
      {showProfil && (
        <ProfilModal
          utilisateur={utilisateur}
          onClose={() => setShowProfil(false)}
          onLogout={handleLogout}
        />
      )}

    </div>
  )
}
