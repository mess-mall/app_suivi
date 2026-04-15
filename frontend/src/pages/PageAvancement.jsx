import { useState, useEffect } from 'react'
import {
  ComposedChart, Bar, Line,
  LineChart, BarChart,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer,
} from 'recharts'
import KpiCard from '../components/KpiCard'
import Card    from '../components/Card'
import { getAvancement } from '../services/api'

// ─── Loader ──────────────────────────────────────────────────
function Loader() {
  return (
    <div style={{ display:'flex', justifyContent:'center', alignItems:'center',
                  height:300, gap:12, color:'#64748b' }}>
      <div style={{ width:28, height:28, border:'3px solid #e2e8f0',
                    borderTopColor:'#003087', borderRadius:'50%',
                    animation:'spin 0.8s linear infinite' }} />
      Chargement...
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}

// ─── Tooltip courbe cumulée ───────────────────────────────────
function TooltipCumul({ active, payload, label }) {
  if (!active || !payload?.length) return null
  const realise    = payload.find(p => p.dataKey === 'cumul')?.value          ?? 0
  const objectif   = payload.find(p => p.dataKey === 'objectif_cumul')?.value ?? 0
  const journalier = payload.find(p => p.dataKey === 'journalier')?.value     ?? 0
  const ecart = realise - objectif
  return (
    <div style={{
      background:'white', border:'1px solid #e2e8f0', borderRadius:10,
      padding:'12px 16px', fontSize:12, boxShadow:'0 4px 16px rgba(0,0,0,0.12)',
      minWidth: 200,
    }}>
      <div style={{ fontWeight:700, color:'#1e293b', marginBottom:8,
                    borderBottom:'1px solid #f1f5f9', paddingBottom:6 }}>
        {label}
      </div>
      <div style={{ marginBottom:3 }}>
        📅 Enquêtés ce jour : <strong style={{ color:'#003087' }}>{journalier}</strong>
      </div>
      <div style={{ color:'#003087', marginBottom:3 }}>
        📈 Cumulé réel : <strong>{realise}</strong>
      </div>
      <div style={{ color:'#f59e0b', marginBottom:8 }}>
        🎯 Objectif cumulé : <strong>{objectif}</strong>
      </div>
      <div style={{
        paddingTop:6, borderTop:'1px solid #f1f5f9', fontWeight:700,
        color: ecart >= 0 ? '#166534' : '#991b1b',
      }}>
        {ecart >= 0
          ? `↑ En avance de ${ecart}`
          : `↓ En retard de ${Math.abs(ecart)}`}
      </div>
    </div>
  )
}

// ─── Calcul estimation date de fin ───────────────────────────
// Logique : moyenne journalière = total réalisé / nb jours actifs
// Jours restants = ceil(restant / moyenne)
// Ex : 10 ménages total, 2 le J1 + 3 le J2 = 5 faits, moy = 2.5/j
//      restant = 5, jours = ceil(5/2.5) = 2 → fin dans 2 jours
function estimerDateFin(total, totalMenages, evolution) {
  if (!total || !totalMenages || total >= totalMenages || !evolution?.length) return null

  // Moyenne sur TOUS les jours actifs (rythme cumulé)
  const nbJoursActifs = evolution.length
  const moyGlobale    = total / nbJoursActifs

  // Moyenne récente (7 derniers jours) pour tendance actuelle
  const derniers    = evolution.slice(-7)
  const sommeRecent = derniers.reduce((acc, e) => acc + (e.journalier ?? 0), 0)
  const moyRecente  = sommeRecent / (derniers.length || 1)

  // On utilise la moyenne récente pour l'estimation
  const moy = moyRecente > 0 ? moyRecente : moyGlobale
  if (moy <= 0) return null

  const restant       = totalMenages - total
  const joursRestants = Math.ceil(restant / moy)

  const dateFin = new Date()
  dateFin.setDate(dateFin.getDate() + joursRestants)

  return {
    joursRestants,
    dateFin:     dateFin.toLocaleDateString('fr-FR', { day:'numeric', month:'long', year:'numeric' }),
    moyRecente:  Math.round(moyRecente * 10) / 10,
    moyGlobale:  Math.round(moyGlobale * 10) / 10,
    nbJours:     nbJoursActifs,
    restant,
  }
}

// ─── Page principale ──────────────────────────────────────────
export default function PageAvancement({ filtre = {} }) {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    getAvancement(filtre).then(setData).finally(() => setLoading(false))
  }, [filtre.superviseur, filtre.controleur, filtre.agent])

  if (loading) return <Loader />
  if (!data)   return (
    <div style={{ color:'#94a3b8', padding:40, textAlign:'center' }}>
      Données indisponibles
    </div>
  )

  // ── Valeurs sécurisées ──────────────────────────────────────
  // BUG 1 corrigé : d.objectif n'existe pas dans /api/avancement
  //                 → utiliser d.total_menages
  const total        = Number(data.total)                                   || 0
  const totalMenages = Number(data.total_menages) || Number(data.objectif) || 0
  const taux_global  = totalMenages > 0
    ? Math.round((total / totalMenages) * 1000) / 10
    : 0
  const complets     = Number(data.complets)      || 0
  const restant      = Math.max(0, totalMenages - total)

  const aujourdhui   = Number(data.aujourd_hui)   || 0
  // BUG 2 corrigé : obj_jour = nb_agents × 6 (calculé côté backend)
  const obj_jour     = Number(data.obj_jour)      || 0
  const nb_agents    = Number(data.nb_agents)     || 0
  const taux_jour    = obj_jour > 0
    ? Math.round((aujourdhui / obj_jour) * 1000) / 10
    : 0
  const moyenne_jour = Number(data.moyenne_jour)  || 0
  const evolution    = Array.isArray(data.evolution) ? data.evolution : []
  const par_agent    = Array.isArray(data.par_agent)    ? data.par_agent    : []
  const par_ctr      = Array.isArray(data.par_controleur) ? data.par_controleur : []
  const par_sup      = Array.isArray(data.par_superviseur) ? data.par_superviseur : []

  // Écart global calculé depuis le dernier point de la courbe
  const dernierPt  = evolution[evolution.length - 1]
  const ecartGlobal = dernierPt
    ? (Number(dernierPt.cumul) || 0) - (Number(dernierPt.objectif_cumul) || 0)
    : 0
  const ecartBg    = ecartGlobal >= 0 ? '#dcfce7' : '#fee2e2'
  const ecartColor = ecartGlobal >= 0 ? '#166534' : '#991b1b'
  const ecartLabel = ecartGlobal >= 0
    ? `+${ecartGlobal} en avance`
    : `${ecartGlobal} en retard`

  // Couleur KPI journalier
  const couleurJour = taux_jour >= 100 ? '#00843D'
    : taux_jour >= 60  ? '#f59e0b' : '#ef4444'

  // Estimation de fin
  const estimation = estimerDateFin(total, totalMenages, evolution)

  return (
    <div>
      {/* En-tête */}
      <div style={{ marginBottom:20 }}>
        <h1 style={{ fontSize:20, fontWeight:700, color:'#1e293b' }}>
          Avancement de l'enquête
        </h1>
        <p style={{ color:'#64748b', marginTop:3, fontSize:13 }}>
          {nb_agents} agent{nb_agents > 1 ? 's' : ''} ·
          Objectif journalier : {obj_jour} ménages/jour
          ({nb_agents} × 6)
        </p>
      </div>

      {/* ── KPIs ── */}
      <div style={{
        display:'grid',
        gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))',
        gap:12, marginBottom:18,
      }}>
        {/* BUG 1 : sub utilisait d.objectif → remplacé par totalMenages */}
        <KpiCard
          value={total}
          label="Total interviews"
          sub={`sur ${totalMenages} assignés`}
          color="#003087"
        />
        <KpiCard
          value={`${taux_global}%`}
          label="Progression"
          sub={`objectif : ${totalMenages} ménages`}
          color="#0ea5e9"
        />
        <KpiCard
          value={complets}
          label="Achevées"
          sub="sans erreur"
          color="#22c55e"
        />
        {/* BUG 2 : obj_jour = nb_agents × 6, pas 10 */}
        <KpiCard
          value={aujourdhui}
          label="Aujourd'hui"
          sub={`obj. ${obj_jour}/j (${nb_agents}×6)`}
          color={couleurJour}
        />
        <KpiCard
          value={`${taux_jour}%`}
          label="Taux journalier"
          sub="vs objectif du jour"
          color={couleurJour}
        />
        <KpiCard
          value={moyenne_jour}
          label="Moy./jour"
          sub="depuis le début"
          color="#8b5cf6"
        />
      </div>

      {/* ── Progression globale (barre) ── */}
      <Card title="Progression globale">
        <div style={{
          display:'flex', justifyContent:'space-between',
          alignItems:'center', marginBottom:8, flexWrap:'wrap', gap:8,
        }}>
          <span style={{ color:'#22c55e', fontWeight:600, fontSize:13 }}>
            {total} réalisées
          </span>
          {/* BUG 3 : "undefined (en retard)" → recalculé localement */}
          <span style={{
            padding:'3px 12px', borderRadius:20,
            background:ecartBg, color:ecartColor,
            fontWeight:700, fontSize:12,
          }}>
            {ecartLabel}
          </span>
          {/* BUG 4 : "NaN restantes" → Math.max(0, totalMenages - total) */}
          <span style={{ color:'#f59e0b', fontWeight:600, fontSize:13 }}>
            {restant} restantes sur {totalMenages}
          </span>
        </div>
        <div style={{ height:26, background:'#f1f5f9', borderRadius:6, overflow:'hidden' }}>
          <div style={{
            height:'100%',
            width:`${Math.min(taux_global, 100)}%`,
            background:'linear-gradient(90deg,#003087,#00843D)',
            borderRadius:6, transition:'width 0.6s',
            display:'flex', alignItems:'center',
            justifyContent:'flex-end', paddingRight:10,
            minWidth: taux_global > 0 ? 40 : 0,
          }}>
            {taux_global > 0 && (
              <span style={{ color:'white', fontWeight:700, fontSize:12 }}>
                {taux_global}%
              </span>
            )}
          </div>
        </div>
        <div style={{
          display:'flex', justifyContent:'space-between',
          marginTop:6, fontSize:11, color:'#94a3b8',
        }}>
          <span>0</span>
          <span>Objectif : {totalMenages} ménages</span>
        </div>
      </Card>

      {/* ── Évolution journalière et cumulée ── */}
      <Card title="Évolution journalière et cumulée">
        {evolution.length > 0 ? (
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={evolution}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="date" tick={{ fontSize:11 }} />
              <YAxis tick={{ fontSize:11 }} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="cumul"      name="Cumulé"   stroke="#003087" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="journalier" name="Par jour"  stroke="#00843D" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div style={{ textAlign:'center', color:'#94a3b8', padding:40 }}>
            Aucune donnée disponible
          </div>
        )}
      </Card>

      {/* ── Classements ── */}
      <div style={{
        display:'grid',
        gridTemplateColumns:'repeat(auto-fit,minmax(280px,1fr))',
        gap:16,
      }}>

        {/* Classement enquêteurs — avec scroll */}
        <Card title="Classement des enquêteurs">
          <div style={{ maxHeight:340, overflowY:'auto', paddingRight:4 }}>
            {par_agent.length === 0 ? (
              <div style={{ color:'#94a3b8', fontSize:13, padding:16, textAlign:'center' }}>
                Aucun agent
              </div>
            ) : par_agent.map((a, i) => {
              const maxVal = par_agent[0]?.total || 1
              return (
                <div key={a.agent} style={{
                  display:'flex', alignItems:'center', gap:8, marginBottom:9,
                  padding:'5px 6px', borderRadius:7,
                  background: i===0?'#eff6ff': i===1?'#f0fdf4': i===2?'#fefce8':'transparent',
                }}>
                  <span style={{
                    width:22, height:22, borderRadius:'50%', flexShrink:0,
                    background: i===0?'#FFD700': i===1?'#94a3b8': i===2?'#b45309':'#e2e8f0',
                    color: i<3?'white':'#475569',
                    display:'flex', alignItems:'center', justifyContent:'center',
                    fontSize:10, fontWeight:700,
                  }}>
                    {i===0?'🥇': i===1?'🥈': i===2?'🥉': i+1}
                  </span>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontSize:13, fontWeight:500,
                                  whiteSpace:'nowrap', overflow:'hidden',
                                  textOverflow:'ellipsis' }}>
                      {a.agent}
                    </div>
                    <div style={{ fontSize:10, color:'#94a3b8' }}>{a.controleur}</div>
                  </div>
                  <div style={{ flex:1, height:7, background:'#f1f5f9',
                                borderRadius:4, overflow:'hidden' }}>
                    <div style={{
                      height:'100%', borderRadius:4, background:'#003087',
                      width:`${Math.min((a.total / maxVal) * 100, 100)}%`,
                      transition:'width 0.4s',
                    }} />
                  </div>
                  <span style={{ fontSize:12, fontWeight:600,
                                 width:24, textAlign:'right' }}>
                    {a.total}
                  </span>
                </div>
              )
            })}
          </div>
        </Card>

        {/* Par contrôleur — avec scroll */}
        <Card title="Par contrôleur">
          <div style={{ maxHeight:340, overflowY:'auto' }}>
            <ResponsiveContainer width="100%" height={Math.max(220, par_ctr.length * 40)}>
              <BarChart data={par_ctr} layout="vertical"
                        margin={{ top:0, right:10, left:0, bottom:0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis type="number" tick={{ fontSize:11 }} />
                <YAxis dataKey="controleur" type="category"
                       tick={{ fontSize:10 }} width={80} />
                <Tooltip />
                <Legend />
                <Bar dataKey="total"      name="Total"      fill="#94a3b8" radius={[0,3,3,0]} />
                <Bar dataKey="completees" name="Achevées"   fill="#003087" radius={[0,3,3,0]} />
                <Bar dataKey="val_hq"     name="Validés HQ" fill="#00843D" radius={[0,3,3,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* ── Par superviseur ── */}
      {par_sup.length > 0 && (
        <Card title="Performance par superviseur">
          <div style={{ display:'flex', gap:12, flexWrap:'wrap' }}>
            {par_sup.map(s => {
              const pct = totalMenages > 0
                ? Math.round((s.total / totalMenages) * 100)
                : 0
              return (
                <div key={s.superviseur} style={{
                  flex:1, minWidth:180,
                  background:'#f8fafc', borderRadius:10,
                  padding:'14px 18px', border:'1px solid #e2e8f0',
                }}>
                  <div style={{ fontSize:14, fontWeight:700, color:'#003087', marginBottom:8 }}>
                    {s.superviseur}
                  </div>
                  {[
                    { lbl:'Total',       val:s.total,      col:'#1e293b' },
                    { lbl:'Achevées',    val:s.completees, col:'#003087' },
                    { lbl:'Validées HQ', val:s.val_hq,     col:'#00843D' },
                  ].map(r => (
                    <div key={r.lbl} style={{
                      display:'flex', justifyContent:'space-between',
                      fontSize:13, marginBottom:4,
                    }}>
                      <span style={{ color:'#64748b' }}>{r.lbl}</span>
                      <strong style={{ color:r.col }}>{r.val}</strong>
                    </div>
                  ))}
                  <div style={{ height:6, background:'#e2e8f0',
                                borderRadius:3, overflow:'hidden', marginTop:8 }}>
                    <div style={{
                      height:'100%', borderRadius:3,
                      background:'linear-gradient(90deg,#003087,#00843D)',
                      width:`${Math.min(pct,100)}%`,
                    }} />
                  </div>
                  <div style={{ fontSize:11, color:'#94a3b8', marginTop:3, textAlign:'right' }}>
                    {pct}% du total
                  </div>
                </div>
              )
            })}
          </div>
        </Card>
      )}

      {/* ── Estimation date de fin ── */}
      {estimation ? (
        <Card title="📅 Estimation de fin d'enquête" color="#8b5cf6">
          <div style={{ display:'flex', gap:14, flexWrap:'wrap', alignItems:'stretch' }}>

            {/* Jours restants */}
            <div style={{
              flex:1, minWidth:120,
              background:'linear-gradient(135deg,#f5f3ff,#ede9fe)',
              borderRadius:12, padding:'20px 16px', textAlign:'center',
              border:'1px solid #ddd6fe',
            }}>
              <div style={{ fontSize:44, fontWeight:700, color:'#6b21a8', lineHeight:1 }}>
                {estimation.joursRestants}
              </div>
              <div style={{ fontSize:13, color:'#7c3aed', marginTop:6, fontWeight:600 }}>
                jour{estimation.joursRestants > 1 ? 's' : ''} restant{estimation.joursRestants > 1 ? 's' : ''}
              </div>
            </div>

            {/* Détails */}
            <div style={{
              flex:3, minWidth:200,
              background:'#f8fafc', borderRadius:12,
              padding:'16px 20px', border:'1px solid #e2e8f0',
            }}>
              <div style={{ fontSize:12, color:'#64748b', marginBottom:4 }}>
                Date estimée de fin :
              </div>
              <div style={{ fontSize:20, fontWeight:700, color:'#8b5cf6', marginBottom:14 }}>
                {estimation.dateFin}
              </div>

              {/* Détails du calcul */}
              <div style={{ display:'flex', gap:16, flexWrap:'wrap', marginBottom:12 }}>
                <div style={{ textAlign:'center', flex:1, minWidth:80 }}>
                  <div style={{ fontSize:20, fontWeight:700, color:'#003087' }}>
                    {estimation.restant}
                  </div>
                  <div style={{ fontSize:11, color:'#94a3b8' }}>ménages restants</div>
                </div>
                <div style={{ textAlign:'center', fontSize:20, color:'#94a3b8', display:'flex', alignItems:'center' }}>÷</div>
                <div style={{ textAlign:'center', flex:1, minWidth:80 }}>
                  <div style={{ fontSize:20, fontWeight:700, color:'#00843D' }}>
                    {estimation.moyRecente}
                  </div>
                  <div style={{ fontSize:11, color:'#94a3b8' }}>moy./jour (7j)</div>
                </div>
                <div style={{ textAlign:'center', fontSize:20, color:'#94a3b8', display:'flex', alignItems:'center' }}>=</div>
                <div style={{ textAlign:'center', flex:1, minWidth:80 }}>
                  <div style={{ fontSize:20, fontWeight:700, color:'#8b5cf6' }}>
                    {estimation.joursRestants} j.
                  </div>
                  <div style={{ fontSize:11, color:'#94a3b8' }}>résultat</div>
                </div>
              </div>

              <div style={{
                padding:'8px 12px', borderRadius:8,
                background:'#eff6ff', border:'1px solid #bfdbfe',
                fontSize:12, color:'#1e40af',
              }}>
                ℹ️ Calculé sur le rythme des 7 derniers jours.
                Moyenne globale depuis le début : {estimation.moyGlobale} ménages/jour
                sur {estimation.nbJours} jour{estimation.nbJours > 1 ? 's' : ''} actif{estimation.nbJours > 1 ? 's' : ''}.
              </div>
            </div>
          </div>
        </Card>
      ) : total >= totalMenages && totalMenages > 0 ? (
        <Card title="🎉 Enquête terminée !" color="#00843D">
          <div style={{
            textAlign:'center', padding:24,
            background:'#f0fdf4', borderRadius:12, border:'1px solid #86efac',
          }}>
            <div style={{ fontSize:36, marginBottom:8 }}>🎉</div>
            <div style={{ fontSize:18, fontWeight:700, color:'#166534' }}>
              Tous les {totalMenages} ménages ont été enquêtés !
            </div>
          </div>
        </Card>
      ) : null}

    </div>
  )
}
