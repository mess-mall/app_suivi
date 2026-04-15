import logoISSEA from '../assets/logo-issea.jpg'

const NAV = [
  { id:'avancement',  icon:'📈', label:'Avancement',  desc:'Progression enquête'    },
  { id:'qualite',     icon:'🔍', label:'Qualité',      desc:'Détection erreurs'      },
  { id:'performance', icon:'⚡', label:'Performance',  desc:'Évaluation équipes'     },
  { id:'operations',  icon:'⚙️', label:'Opérations',  desc:'Gestion administrative'  },
]

const sel = {
  width: '100%', padding: '8px 10px',
  borderRadius: 7,
  border: '1px solid rgba(255,255,255,0.18)',
  background: 'rgba(255,255,255,0.09)',
  color: 'white', fontSize: 13,
  cursor: 'pointer', outline: 'none',
  appearance: 'none',
  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M0 0l5 6 5-6z' fill='%2394a3b8'/%3E%3C/svg%3E")`,
  backgroundRepeat: 'no-repeat',
  backgroundPosition: 'right 10px center',
  paddingRight: 30,
}
const lbl = {
  display: 'block', fontSize: 10, color: '#94a3b8',
  textTransform: 'uppercase', letterSpacing: '0.08em',
  marginBottom: 5, fontWeight: 700,
}

function ISSEALogoSidebar() {
  return (
    <img
      src={logoISSEA}
      alt="ISSEA"
      style={{
        width: 80, height: 80,
        objectFit: 'contain',
        borderRadius: 8,
        background: 'white',
        padding: 3,
        flexShrink: 0,
      }}
    />
  )
}

export default function Sidebar({
  page, onNav, resume, hierarchie, filtre,
  utilisateur, peutFiltrer,
  onSelectSuperviseur, onSelectControleur, onSelectAgent,
  onClearFiltre, onLogout,
  open = true, onToggle,
}) {
  const pct = resume?.taux ?? 0
  const h   = hierarchie

  const sup_list = h ? h.superviseurs : []
  const ctr_list = h && filtre.superviseur
    ? (h.controleurs[filtre.superviseur] || [])
    : h ? Object.values(h.controleurs || {}).flat() : []
  const agt_list = h && filtre.controleur
    ? (h.agents[filtre.controleur] || [])
    : h && filtre.superviseur
      ? ctr_list.flatMap(c => h.agents[c] || [])
      : h ? Object.values(h.agents || {}).flat() : []

  // ── Mode réduit (icônes seulement) ──────────────────────────
  if (!open) {
    return (
      <aside style={{
        width: 52,
        minWidth: 52,
        background: 'linear-gradient(180deg, #1a3d12 0%, #2D6A27 100%)',
        color: 'white',
        display: 'flex', flexDirection: 'column',
        alignItems: 'center',
        height: '100vh',
        transition: 'width 0.25s, min-width 0.25s',
        flexShrink: 0,
        borderRight: '1px solid rgba(255,215,0,0.15)',
        overflowY: 'auto',
      }}>
        {/* Logo réduit */}
        <div style={{ padding: '0', borderBottom: '1px solid rgba(255,215,0,0.15)', width: '100%', display:'flex', justifyContent:'center' }}>
          <ISSEALogoSidebar />
        </div>

        {/* Navigation icônes */}
        <div style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:4, padding:'12px 0' }}>
          {NAV.map(item => (
            <button
              key={item.id}
              onClick={() => onNav(item.id)}
              title={item.label}
              style={{
                width: 50, height: 50,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                borderRadius: 8, border: 'none',
                background: page === item.id ? 'rgba(0,132,61,0.4)' : 'transparent',
                color: 'white', cursor: 'pointer', fontSize: 18,
                borderLeft: page === item.id ? '3px solid #00843D' : '3px solid transparent',
                transition: 'all 0.15s',
              }}
              onMouseEnter={e => { if (page !== item.id) e.currentTarget.style.background='rgba(255,255,255,0.1)' }}
              onMouseLeave={e => { if (page !== item.id) e.currentTarget.style.background='transparent' }}
            >
              {item.icon}
            </button>
          ))}
        </div>

      </aside>
    )
  }

  // ── Mode plein ───────────────────────────────────────────────
  return (
    <aside style={{
      width: 310,
      minWidth: 310,
      background: 'linear-gradient(180deg, #1a3d12 0%, #2D6A27 100%)',
      color: 'white',
      display: 'flex', flexDirection: 'column',
      height: '100vh', overflowY: 'auto', overflowX: 'hidden',
      transition: 'width 0.25s, min-width 0.25s',
      flexShrink: 0,
      borderRight: '1px solid rgba(255,215,0,0.15)',
    }}>

      {/* ─ Header ─ */}
      <div style={{
        padding: '5px 14px 16px 14px',
        borderBottom: '1px solid rgba(255,215,0,0.15)',
        display: 'flex', alignItems: 'center', gap: 10,
      }}>
        <ISSEALogoSidebar />
        <div style={{ overflow: 'hidden', flex:1 }}>
          <div style={{ fontWeight: 700, fontSize: 20, whiteSpace: 'nowrap', color: 'white', letterSpacing: '-0.2px' }}>
            ISSEA
          </div>
          <div style={{ fontSize: 14, color: 'rgba(255,215,0,0.8)', whiteSpace: 'nowrap' }}>
            Application de suivi d'enquete
          </div>
        </div>
      </div>



      {/* ─ Progression ─ */}
      {resume && (
        <div style={{ padding: '12px 14px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, color: '#94a3b8', marginBottom: 6 }}>
            <span>
              {filtre.superviseur ? `Équipe ${filtre.superviseur}`
               : filtre.controleur ? `CTR ${filtre.controleur}`
               : 'Avancement global'}
            </span>
            <span style={{ color: '#FFD700', fontWeight: 700 }}>{pct}%</span>
          </div>
          <div style={{ height: 6, background: 'rgba(255,255,255,0.1)', borderRadius: 3, overflow: 'hidden' }}>
            <div style={{
              height: '100%', borderRadius: 3,
              width: `${Math.min(pct, 100)}%`,
              background: 'linear-gradient(90deg, #00843D, #00a84f)',
              transition: 'width 0.6s ease',
            }} />
          </div>
          <div style={{ fontSize: 14, color: '#64748b', marginTop: 4 }}>
            {resume.total} / {resume.objectif} interviews
          </div>
        </div>
      )}

      {/* ─ KPIs ─ */}
      {resume && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          {[
            { val: resume.aujourd_hui, lbl: "Auj.",    col: 'white'   },
            { val: resume.val_hq,      lbl: 'Val. HQ', col: '#86efac' },
            { val: resume.attente,     lbl: 'Attente', col: '#fde68a' },
            { val: resume.rejetes,     lbl: 'Rejetés', col: '#fca5a5' },
          ].map((k, i) => (
            <div key={i} style={{
              padding: '9px 12px', textAlign: 'center',
              borderRight:  i%2===0 ? '1px solid rgba(255,255,255,0.06)' : 'none',
              borderBottom: i<2     ? '1px solid rgba(255,255,255,0.06)' : 'none',
            }}>
              <div style={{ fontSize: 18, fontWeight: 700, color: k.col }}>{k.val}</div>
              <div style={{ fontSize: 14, color: '#94a3b8', marginTop: 1 }}>{k.lbl}</div>
            </div>
          ))}
        </div>
      )}

      {/* ─ Alertes ─ */}
      {resume?.alertes?.length > 0 && (
        <div style={{ padding: '8px 14px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          {resume.alertes.map((a, i) => (
            <div key={i} style={{ display: 'flex', gap: 6, fontSize: 14, color: '#fbbf24', marginBottom: 3, lineHeight: 1.4 }}>
              <span style={{ flexShrink: 0 }}>⚠</span><span>{a}</span>
            </div>
          ))}
        </div>
      )}

      {/* Scrollable */}
      <div style={{ flex: 1, overflowY: 'auto' }}>

        {/* ─ Navigation ─ */}
        <div style={{ padding: '10px 8px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <div style={{ fontSize: 14, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em', padding: '2px 8px 8px', fontWeight: 700 }}>
            Navigation
          </div>
          {NAV.map(item => (
            <button key={item.id} onClick={() => onNav(item.id)} style={{
              width: '100%', display: 'flex', alignItems: 'center', gap: 10,
              padding: '10px 10px', borderRadius: 8, border: 'none', marginBottom: 2,
              background: page === item.id ? 'rgba(0,132,61,0.3)' : 'transparent',
              color: page === item.id ? 'white' : '#cbd5e1',
              cursor: 'pointer', textAlign: 'left',
              borderLeft: page === item.id ? '3px solid #00843D' : '3px solid transparent',
              transition: 'all 0.15s',
            }}
              onMouseEnter={e => { if (page !== item.id) e.currentTarget.style.background='rgba(255,255,255,0.07)' }}
              onMouseLeave={e => { if (page !== item.id) e.currentTarget.style.background='transparent' }}
            >
              <span style={{ fontSize: 20 }}>{item.icon}</span>
              <div>
                <div style={{ fontSize: 16, fontWeight: 600 }}>{item.label}</div>
                <div style={{ fontSize: 14, color: '#64748b' }}>{item.desc}</div>
              </div>
              {page === item.id && (
                <span style={{ marginLeft: 'auto', color: '#00843D', fontSize: 18 }}>›</span>
              )}
            </button>
          ))}
        </div>

        {/* ─ Filtres ─ */}
        <div style={{ padding: '14px 14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <span style={{ fontSize: 14, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 700 }}>
              Filtres
            </span>
            {(filtre.controleur || filtre.agent || (filtre.superviseur && utilisateur?.role === 'admin')) && (
              <button onClick={onClearFiltre} style={{
                background: 'rgba(0,132,61,0.25)', color: '#86efac',
                border: '1px solid rgba(0,132,61,0.4)',
                borderRadius: 5, padding: '2px 8px',
                cursor: 'pointer', fontSize: 14, fontWeight: 700,
              }}>✕ Effacer</button>
            )}
          </div>

          {/* SELECT Superviseur */}
          {peutFiltrer ? (
            <div style={{ marginBottom: 13 }}>
              <label style={lbl}>Superviseur</label>
              <select style={sel} value={filtre.superviseur || ''}
                onChange={e => { const v=e.target.value; if(v==='') onClearFiltre(); else onSelectSuperviseur(v) }}>
                <option value="" style={{ background:'#001d52' }}>— Tous —</option>
                {sup_list.map(s => <option key={s} value={s} style={{ background:'#001d52' }}>{s}</option>)}
              </select>
            </div>
          ) : utilisateur?.role === 'superviseur' ? (
            <div style={{ marginBottom: 13 }}>
              <label style={lbl}>Superviseur</label>
              <div style={{ padding:'8px 10px', borderRadius:7, fontSize:14, background:'rgba(0,132,61,0.2)', border:'1px solid rgba(0,132,61,0.4)', color:'#86efac', fontWeight:700 }}>
                {utilisateur.nom}
              </div>
            </div>
          ) : null}

          {/* SELECT Contrôleur */}
          {utilisateur?.role !== 'controleur' ? (
            <div style={{ marginBottom: 13 }}>
              <label style={lbl}>Contrôleur</label>
              <select style={{ ...sel, opacity: ctr_list.length===0?0.4:1 }}
                value={filtre.controleur || ''} disabled={ctr_list.length===0}
                onChange={e => {
                  const v=e.target.value
                  if(v==='') { if(filtre.superviseur) onSelectSuperviseur(filtre.superviseur); else onClearFiltre() }
                  else onSelectControleur(v)
                }}>
                <option value="" style={{ background:'#001d52' }}>— Tous —</option>
                {ctr_list.map(c => <option key={c} value={c} style={{ background:'#001d52' }}>{c}</option>)}
              </select>
            </div>
          ) : (
            <div style={{ marginBottom: 13 }}>
              <label style={lbl}>Contrôleur</label>
              <div style={{ padding:'8px 10px', borderRadius:7, fontSize:13, background:'rgba(0,77,179,0.3)', border:'1px solid rgba(0,102,204,0.4)', color:'#93c5fd', fontWeight:700 }}>
                {utilisateur.nom}
              </div>
            </div>
          )}

          {/* SELECT Agent */}
          <div style={{ marginBottom: 13 }}>
            <label style={lbl}>Agent enquêteur</label>
            <select style={{ ...sel, opacity: agt_list.length===0?0.4:1 }}
              value={filtre.agent || ''} disabled={agt_list.length===0}
              onChange={e => {
                const v=e.target.value
                if(v==='') { if(filtre.controleur) onSelectControleur(filtre.controleur); else onClearFiltre() }
                else onSelectAgent(v)
              }}>
              <option value="" style={{ background:'#001d52' }}>— Tous —</option>
              {agt_list.map(a => <option key={a} value={a} style={{ background:'#001d52' }}>{a}</option>)}
            </select>
          </div>

          {/* Filtre actif */}
          {(filtre.superviseur || filtre.controleur || filtre.agent) && (
            <div style={{ padding:'9px 10px', borderRadius:8, background:'rgba(0,132,61,0.15)', border:'1px solid rgba(0,132,61,0.3)', fontSize:12, color:'#86efac' }}>
              <div style={{ fontWeight:700, marginBottom:4, color:'#FFD700' }}>Filtre actif</div>
              {filtre.superviseur && <div>SUP : <strong style={{ color:'white' }}>{filtre.superviseur}</strong></div>}
              {filtre.controleur  && <div>CTR : <strong style={{ color:'white' }}>{filtre.controleur}</strong></div>}
              {filtre.agent       && <div>AGT : <strong style={{ color:'white' }}>{filtre.agent}</strong></div>}
            </div>
          )}
        </div>
      </div>

      {/* ─ Footer sidebar ─ */}
      <div style={{ padding:'10px 14px', borderTop:'1px solid rgba(255,215,0,0.15)', fontSize:11, color:'#FFD700', textAlign:'center' }}>
        ISSEA · Yaoundé · {new Date().getFullYear()}
      </div>
    </aside>
  )
}
