import { useState, useEffect } from 'react'
import KpiCard from '../components/KpiCard'
import Card    from '../components/Card'
import Badge   from '../components/Badge'
import { getQualite } from '../services/api'

function Loader() {
  return (
    <div style={{ display:'flex', justifyContent:'center', alignItems:'center', height:300, gap:12, color:'#64748b' }}>
      <div style={{ width:28, height:28, border:'3px solid #e2e8f0', borderTopColor:'#6366f1', borderRadius:'50%', animation:'spin 0.8s linear infinite' }} />
      Chargement...<style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}

export default function PageQualite({ filtre = {} }) {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    getQualite(filtre).then(setData).finally(() => setLoading(false))
  }, [filtre.superviseur, filtre.controleur, filtre.agent])

  if (loading) return <Loader />
  if (!data)   return <div style={{ color:'#94a3b8', padding:40, textAlign:'center' }}>Données indisponibles</div>

  const d = data

  return (
    <div>
      <div style={{ marginBottom:20 }}>
        <h1 style={{ fontSize:20, fontWeight:700 }}>Qualité des données</h1>
        <p style={{ color:'#64748b', marginTop:3, fontSize:13 }}>Détection des erreurs et suivi des rejets</p>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))', gap:12, marginBottom:18 }}>
        <KpiCard value={`${d.taux_rejet}%`} label="Taux rejet global"    color="#ef4444" />
        <KpiCard value={d.nb_suspects}       label="Interviews suspectes" color="#f59e0b" />
        <KpiCard value={d.alertes.length}    label="Alertes actives"      color="#ef4444" />
        <KpiCard value={d.scores.filter(s=>s.niveau==='Excellent').length} label="Agents excellents" sub="≥ 80/100" color="#22c55e" />
        <KpiCard value={d.scores.filter(s=>s.niveau==='Faible').length}   label="Agents faibles"    sub="< 50/100" color="#ef4444" />
      </div>

      {/* Alertes */}
      {d.alertes.length > 0 && (
        <Card title="Alertes automatiques">
          {d.alertes.map((a,i) => (
            <div key={i} style={{
              display:'flex', alignItems:'flex-start', gap:10, padding:'9px 12px',
              borderRadius:8, marginBottom:7,
              background: a.type==='danger'?'#fee2e2': a.type==='warning'?'#fef9c3':'#dbeafe',
            }}>
              <span style={{
                width:18, height:18, borderRadius:'50%', flexShrink:0,
                background: a.type==='danger'?'#ef4444':a.type==='warning'?'#f59e0b':'#0ea5e9',
                color:'white', display:'flex', alignItems:'center', justifyContent:'center',
                fontSize:10, fontWeight:700,
              }}>{a.type==='danger'?'✕':a.type==='warning'?'!':'i'}</span>
              <span style={{
                fontSize:12,
                color: a.type==='danger'?'#991b1b':a.type==='warning'?'#854d0e':'#1e40af',
              }}>{a.msg}</span>
            </div>
          ))}
        </Card>
      )}

      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(280px,1fr))', gap:16 }}>
        <Card title="Score qualité par enquêteur">
          <div style={{ overflowX:'auto' }}>
            <table style={{ width:'100%', borderCollapse:'collapse', fontSize:12 }}>
              <thead>
                <tr style={{ background:'#f8fafc' }}>
                  {['Agent','CTR','Total','Validés','Rejets','Score','Niveau'].map(h => (
                    <th key={h} style={{ padding:'6px 9px', textAlign:'left', color:'#475569', fontWeight:600, whiteSpace:'nowrap', borderBottom:'2px solid #e2e8f0' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {d.scores.map(s => (
                  <tr key={s.agent} style={{ borderBottom:'1px solid #f1f5f9' }}>
                    <td style={{ padding:'5px 9px', fontWeight:600 }}>{s.agent}</td>
                    <td style={{ padding:'5px 9px', color:'#94a3b8' }}>{s.controleur}</td>
                    <td style={{ padding:'5px 9px' }}>{s.total}</td>
                    <td style={{ padding:'5px 9px' }}>{s.valides}</td>
                    <td style={{ padding:'5px 9px' }}>{s.rejets}</td>
                    <td style={{ padding:'5px 9px' }}>
                      <Badge value={`${s.score}/100`} type={s.score>=80?'ok':s.score>=50?'warn':'bad'} />
                    </td>
                    <td style={{ padding:'5px 9px' }}>
                      <Badge value={s.niveau} type={s.niveau==='Excellent'?'ok':s.niveau==='Moyen'?'warn':'bad'} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title="Taux de rejet par contrôleur">
          <div style={{ overflowX:'auto' }}>
            <table style={{ width:'100%', borderCollapse:'collapse', fontSize:12 }}>
              <thead>
                <tr style={{ background:'#f8fafc' }}>
                  {['Contrôleur','Superviseur','Total','Rejets','Taux'].map(h => (
                    <th key={h} style={{ padding:'6px 9px', textAlign:'left', color:'#475569', fontWeight:600, borderBottom:'2px solid #e2e8f0', whiteSpace:'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {d.rejet_ctr.map(r => (
                  <tr key={r.controleur} style={{ borderBottom:'1px solid #f1f5f9' }}>
                    <td style={{ padding:'5px 9px', fontWeight:600 }}>{r.controleur}</td>
                    <td style={{ padding:'5px 9px', color:'#94a3b8' }}>{r.superviseur}</td>
                    <td style={{ padding:'5px 9px' }}>{r.total}</td>
                    <td style={{ padding:'5px 9px' }}>{r.rejets}</td>
                    <td style={{ padding:'5px 9px' }}>
                      <Badge value={`${r.taux}%`} type={r.taux>30?'bad':r.taux>15?'warn':'ok'} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {d.suspects.length > 0 && (
        <Card title={`Interviews suspectes (${d.suspects.length})`}>
          <div style={{ overflowX:'auto' }}>
            <table style={{ width:'100%', borderCollapse:'collapse', fontSize:12 }}>
              <thead>
                <tr style={{ background:'#f8fafc' }}>
                  {['ID','Agent','CTR','Statut','Date','Erreurs','Non rép.','Raison'].map(h => (
                    <th key={h} style={{ padding:'6px 9px', textAlign:'left', color:'#475569', fontWeight:600, borderBottom:'2px solid #e2e8f0', whiteSpace:'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {d.suspects.map((s,i) => (
                  <tr key={i} style={{ borderBottom:'1px solid #f1f5f9', background:'#fff7ed' }}>
                    <td style={{ padding:'5px 9px', fontFamily:'monospace', fontSize:10, color:'#94a3b8' }}>{s.id}</td>
                    <td style={{ padding:'5px 9px', fontWeight:500 }}>{s.agent}</td>
                    <td style={{ padding:'5px 9px', color:'#94a3b8' }}>{s.controleur}</td>
                    <td style={{ padding:'5px 9px' }}><Badge value={s.statut} type="warn" /></td>
                    <td style={{ padding:'5px 9px' }}>{s.date}</td>
                    <td style={{ padding:'5px 9px' }}>{s.erreurs}</td>
                    <td style={{ padding:'5px 9px' }}>{s.non_rep}</td>
                    <td style={{ padding:'5px 9px' }}>{s.raison}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  )
}
