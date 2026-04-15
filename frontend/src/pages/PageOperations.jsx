import { useState, useEffect } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import KpiCard from '../components/KpiCard'
import Card    from '../components/Card'
import Badge   from '../components/Badge'
import { getOperations } from '../services/api'

function Loader() {
  return (
    <div style={{ display:'flex', justifyContent:'center', alignItems:'center', height:300, gap:12, color:'#64748b' }}>
      <div style={{ width:28, height:28, border:'3px solid #e2e8f0', borderTopColor:'#6366f1', borderRadius:'50%', animation:'spin 0.8s linear infinite' }} />
      Chargement...<style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}

export default function PageOperations({ filtre = {} }) {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    getOperations(filtre).then(setData).finally(() => setLoading(false))
  }, [filtre.superviseur, filtre.controleur, filtre.agent])

  if (loading) return <Loader />
  if (!data)   return <div style={{ color:'#94a3b8', padding:40, textAlign:'center' }}>Données indisponibles</div>

  const d = data

  return (
    <div>
      <div style={{ marginBottom:20 }}>
        <h1 style={{ fontSize:20, fontWeight:700 }}>Gestion opérationnelle</h1>
        <p style={{ color:'#64748b', marginTop:3, fontSize:13 }}>Suivi des assignments et de l'administration</p>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))', gap:12, marginBottom:18 }}>
        <KpiCard value={d.total_assign} label="Total assignments"     sub="créés"                 color="#6366f1" />
        <KpiCard value={d.restants}     label="Assignments restants"  sub="sans interview créée"  color="#f59e0b" />
        <KpiCard value={d.attente}      label="En attente validation" sub="à traiter"             color="#f59e0b" />
        <KpiCard value={d.rejetes}      label="Interviews rejetées"   sub="CTR + superviseur"     color="#ef4444" />
        <KpiCard value={d.charge.length} label="Contrôleurs actifs"  sub="avec interviews"       color="#22c55e" />
      </div>

      {/* Suivi assignments */}
      <Card title="Suivi des assignments">
        <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:28, padding:16, flexWrap:'wrap' }}>
          {[
            { val:d.total_assign,              lbl:'Total créés',     col:'#6366f1' },
            { val:d.total_assign - d.restants, lbl:'Avec interview',  col:'#22c55e' },
            { val:d.restants,                  lbl:'Sans interview',  col:'#f59e0b' },
          ].map((item,i) => (
            <div key={i} style={{ textAlign:'center' }}>
              <div style={{ fontSize:34, fontWeight:700, color:item.col }}>{item.val}</div>
              <div style={{ fontSize:12, color:'#64748b', marginTop:4 }}>{item.lbl}</div>
            </div>
          ))}
        </div>
      </Card>

      {/* Répartition statuts */}
      <Card title="Répartition des statuts d'interviews">
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={d.statuts} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis type="number" tick={{ fontSize:11 }} />
            <YAxis dataKey="statut" type="category" tick={{ fontSize:10 }} width={150} />
            <Tooltip />
            <Bar dataKey="count" name="Interviews" fill="#6366f1" radius={[0,3,3,0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      {/* Charge contrôleurs */}
      <Card title="Tableau de charge des contrôleurs">
        <div style={{ overflowX:'auto' }}>
          <table style={{ width:'100%', borderCollapse:'collapse', fontSize:12 }}>
            <thead>
              <tr style={{ background:'#f8fafc' }}>
                {['Contrôleur','Superviseur','Total','En attente','Validés','Rejetés','Charge'].map(h => (
                  <th key={h} style={{ padding:'6px 9px', textAlign:'left', color:'#475569', fontWeight:600, whiteSpace:'nowrap', borderBottom:'2px solid #e2e8f0' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {d.charge.map(c => {
                const pct = Math.round((c.attente / (c.total||1)) * 100)
                return (
                  <tr key={c.controleur} style={{ borderBottom:'1px solid #f1f5f9' }}>
                    <td style={{ padding:'5px 9px', fontWeight:600 }}>{c.controleur}</td>
                    <td style={{ padding:'5px 9px', color:'#94a3b8' }}>{c.superviseur}</td>
                    <td style={{ padding:'5px 9px' }}>{c.total}</td>
                    <td style={{ padding:'5px 9px' }}><Badge value={c.attente} type={c.attente>5?'warn':'ok'} /></td>
                    <td style={{ padding:'5px 9px' }}>{c.valides}</td>
                    <td style={{ padding:'5px 9px' }}><Badge value={c.rejetes} type={c.rejetes>0?'bad':'ok'} /></td>
                    <td style={{ padding:'5px 9px' }}>
                      <div style={{ display:'flex', alignItems:'center', gap:5 }}>
                        <div style={{ flex:1, height:7, background:'#f1f5f9', borderRadius:4, overflow:'hidden', minWidth:60 }}>
                          <div style={{ height:'100%', borderRadius:4, width:`${Math.min(pct,100)}%`, background:pct>50?'#ef4444':'#22c55e' }} />
                        </div>
                        <span style={{ fontSize:11 }}>{pct}%</span>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
