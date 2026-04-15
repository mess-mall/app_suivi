import { useState, useEffect } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import KpiCard from '../components/KpiCard'
import Card    from '../components/Card'
import Badge   from '../components/Badge'
import { getPerformance } from '../services/api'

function Loader() {
  return (
    <div style={{ display:'flex', justifyContent:'center', alignItems:'center', height:300, gap:12, color:'#64748b' }}>
      <div style={{ width:28, height:28, border:'3px solid #e2e8f0', borderTopColor:'#6366f1', borderRadius:'50%', animation:'spin 0.8s linear infinite' }} />
      Chargement...<style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}

export default function PagePerformance({ filtre = {} }) {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    getPerformance(filtre).then(setData).finally(() => setLoading(false))
  }, [filtre.superviseur, filtre.controleur, filtre.agent])

  if (loading) return <Loader />
  if (!data)   return <div style={{ color:'#94a3b8', padding:40, textAlign:'center' }}>Données indisponibles</div>

  const d = data

  return (
    <div>
      <div style={{ marginBottom:20 }}>
        <h1 style={{ fontSize:20, fontWeight:700 }}>Performance des enquêteurs</h1>
        <p style={{ color:'#64748b', marginTop:3, fontSize:13 }}>Évaluation de la productivité et des taux de validation</p>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))', gap:12, marginBottom:18 }}>
        <KpiCard value={d.agents.length} label="Enquêteurs actifs"      color="#6366f1" />
        <KpiCard value={d.moy_jour}      label="Moy. interviews/jour"    color="#22c55e" />
        <KpiCard value={d.agents.filter(a=>a.statut==='Bon').length}    label="Performants"  sub="≥ objectif"    color="#22c55e" />
        <KpiCard value={d.faibles.length} label="Faible rendement"       sub="< 70% objectif" color="#ef4444" />
        <KpiCard value={d.agents[0]?.agent ?? '—'} label="Meilleur agent" sub={`${d.agents[0]?.total??0} interviews`} color="#14b8a6" />
      </div>

      <Card title="Comparaison des enquêteurs">
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={d.agents}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="agent" tick={{ fontSize:11 }} />
            <YAxis tick={{ fontSize:11 }} />
            <Tooltip />
            <Legend />
            <Bar dataKey="total"   name="Total"       fill="#94a3b8" radius={[3,3,0,0]} />
            <Bar dataKey="complets" name="Achevés"    fill="#6366f1" radius={[3,3,0,0]} />
            <Bar dataKey="val_hq"  name="Validés HQ"  fill="#0ea5e9" radius={[3,3,0,0]} />
            <Bar dataKey="rejets"  name="Rejets"      fill="#ef4444" radius={[3,3,0,0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      <Card title="Tableau de performance complet">
        <div style={{ overflowX:'auto' }}>
          <table style={{ width:'100%', borderCollapse:'collapse', fontSize:12 }}>
            <thead>
              <tr style={{ background:'#f8fafc' }}>
                {['#','Agent','CTR','Superviseur','Total','Jours','Moy/j','% Comp.','% Val.','% Rejet','Productivité','Statut'].map(h => (
                  <th key={h} style={{ padding:'6px 9px', textAlign:'left', color:'#475569', fontWeight:600, whiteSpace:'nowrap', borderBottom:'2px solid #e2e8f0' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {d.agents.map((a,i) => (
                <tr key={a.agent} style={{ borderBottom:'1px solid #f1f5f9', background:a.statut==='Faible'?'#fff7ed':'white' }}>
                  <td style={{ padding:'5px 9px', color:'#94a3b8', fontWeight:700 }}>{i+1}</td>
                  <td style={{ padding:'5px 9px', fontWeight:600 }}>{a.agent}</td>
                  <td style={{ padding:'5px 9px', color:'#64748b' }}>{a.controleur}</td>
                  <td style={{ padding:'5px 9px', color:'#64748b' }}>{a.superviseur}</td>
                  <td style={{ padding:'5px 9px' }}>{a.total}</td>
                  <td style={{ padding:'5px 9px' }}>{a.jours}</td>
                  <td style={{ padding:'5px 9px' }}>{a.moy_jour}</td>
                  <td style={{ padding:'5px 9px' }}><Badge value={`${a.taux_comp}%`}  type={a.taux_comp>=80?'ok':a.taux_comp>=50?'warn':'bad'} /></td>
                  <td style={{ padding:'5px 9px' }}><Badge value={`${a.taux_val}%`}   type={a.taux_val>=70?'ok':a.taux_val>=40?'warn':'bad'} /></td>
                  <td style={{ padding:'5px 9px' }}><Badge value={`${a.taux_rejet}%`} type={a.taux_rejet<=10?'ok':a.taux_rejet<=25?'warn':'bad'} /></td>
                  <td style={{ padding:'5px 9px' }}>
                    <div style={{ display:'flex', alignItems:'center', gap:5 }}>
                      <div style={{ flex:1, height:7, background:'#f1f5f9', borderRadius:4, overflow:'hidden', minWidth:50 }}>
                        <div style={{ height:'100%', borderRadius:4, width:`${Math.min(a.productivite,100)}%`, background:a.productivite>=100?'#22c55e':a.productivite>=70?'#f59e0b':'#ef4444' }} />
                      </div>
                      <span style={{ fontSize:11 }}>{a.productivite}%</span>
                    </div>
                  </td>
                  <td style={{ padding:'5px 9px' }}><Badge value={a.statut} type={a.statut==='Bon'?'ok':a.statut==='Moyen'?'warn':'bad'} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {d.faibles.length > 0 && (
        <Card title="Enquêteurs à faible rendement">
          {d.faibles.map(a => (
            <div key={a.agent} style={{ display:'flex', alignItems:'center', gap:10, padding:'9px 12px', background:'#fef9c3', borderRadius:8, marginBottom:7, fontSize:12 }}>
              <span style={{ background:'#f59e0b', color:'white', width:18, height:18, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:10, fontWeight:700, flexShrink:0 }}>!</span>
              <span>
                <strong>{a.agent}</strong> · CTR : {a.controleur} · SUP : {a.superviseur}
                &nbsp;— {a.moy_jour} interviews/jour · productivité : {a.productivite}%
              </span>
            </div>
          ))}
        </Card>
      )}
    </div>
  )
}
