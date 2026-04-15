from fastapi import FastAPI, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
import requests, os, time, pathlib
from dotenv import load_dotenv
from datetime import datetime, timezone
from collections import defaultdict
from typing import Optional

load_dotenv()

app = FastAPI()

# ══════════════════════════════════════════════════════════════
# MIDDLEWARE CORS — DOIT ÊTRE EN PREMIER
# ══════════════════════════════════════════════════════════════
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Config ──────────────────────────────────────────────────
SS_URL       = os.getenv("SS_URL",       "https://wurtzitic-michele-catabolic.ngrok-free.dev")
SS_WORKSPACE = os.getenv("SS_WORKSPACE", "envtest")
SS_USER      = os.getenv("SS_USERNAME",  "mess")
SS_PASS      = os.getenv("SS_PASSWORD",  "")
OBJECTIF_TOTAL    = 500
OBJECTIF_PAR_JOUR = 10
HEADERS = {"ngrok-skip-browser-warning": "true"}
CTR_SUP_ENV = os.getenv("CTR_SUP_MAP", "")

STATUS_FR = {
    "InterviewerAssigned":    "Assigné enquêteur",
    "SupervisorAssigned":     "Assigné superviseur",
    "Completed":              "Achevé",
    "RejectedBySupervisor":   "Rejeté Contrôleur",
    "ApprovedBySupervisor":   "Approuvé Contrôleur",
    "RejectedByHeadquarters": "Rejeté Superviseur",
    "ApprovedByHeadquarters": "Approuvé Superviseur",
}

_hier_cache      = {}
_hier_cache_time = 0

# ─── Helpers ─────────────────────────────────────────────────
def ss_get(endpoint, params={}, user=None, pwd=None):
    url = f"{SS_URL}/{SS_WORKSPACE}/api/{endpoint}"
    r   = requests.get(url, params=params, headers=HEADERS,
                       auth=(user or SS_USER, pwd or SS_PASS))
    r.raise_for_status()
    return r.json()

def parse_dt(s):
    if not s: return None
    try:    return datetime.fromisoformat(s.replace("Z", "+00:00"))
    except: return None

def all_pages(endpoint, key, limit=100):
    items, offset = [], 0
    while True:
        d     = ss_get(endpoint, {"limit": limit, "offset": offset})
        batch = d.get(key, [])
        total = d.get("TotalCount", 0)
        items.extend(batch)
        if offset + limit >= total: break
        offset += limit
    return items

# ══════════════════════════════════════════════════════════════
# HIÉRARCHIE
# ══════════════════════════════════════════════════════════════
def get_hierarchie():
    global _hier_cache, _hier_cache_time
    if _hier_cache and (time.time() - _hier_cache_time) < 600:
        return _hier_cache

    hier = {
        "superviseurs": [], "controleurs": {}, "agents": {},
        "agent_ctr": {}, "agent_sup": {}, "ctr_sup": {},
    }

    try:
        data = ss_get("v1/supervisors", {"limit": 200})
        all_supervisors = data.get("Users", [])

        ctrs = {}
        sups = {}
        for user in all_supervisors:
            nom = user.get("UserName", "")
            uid = user.get("UserId", "")
            if nom.upper().startswith("CTR"):
                ctrs[nom] = uid
            elif nom.upper().startswith("SUP"):
                sups[nom] = uid
            elif nom:
                ctrs[nom] = uid

        hier["superviseurs"] = sorted(sups.keys())

        agents_par_ctr = defaultdict(list)
        for ctr_nom, ctr_uuid in ctrs.items():
            try:
                r = requests.get(
                    f"{SS_URL}/{SS_WORKSPACE}/api/v1/supervisors/{ctr_uuid}/interviewers",
                    params={"limit": 200}, headers=HEADERS, auth=(SS_USER, SS_PASS))
                if r.status_code == 200:
                    for itw in r.json().get("Users", []):
                        agt = itw.get("UserName", "")
                        if agt:
                            agents_par_ctr[ctr_nom].append(agt)
                            hier["agent_ctr"][agt] = ctr_nom
            except Exception as e:
                print(f"[WARN] Agents de {ctr_nom} : {e}")

        hier["agents"] = {c: sorted(a) for c, a in agents_par_ctr.items()}

        ctr_sup_map = {}
        if CTR_SUP_ENV:
            for pair in CTR_SUP_ENV.split(","):
                if ":" in pair:
                    c, s = pair.strip().split(":", 1)
                    ctr_sup_map[c.strip()] = s.strip()
            print(f"[INFO] CTR→SUP depuis .env : {ctr_sup_map}")

        if not ctr_sup_map and sups and ctrs:
            sup_list = sorted(sups.keys())
            for i, ctr in enumerate(sorted(ctrs.keys())):
                ctr_sup_map[ctr] = sup_list[i % len(sup_list)]
            print(f"[INFO] CTR→SUP automatique : {ctr_sup_map}")

        if not sups:
            for ctr in ctrs:
                ctr_sup_map[ctr] = "Superviseur général"
            hier["superviseurs"] = ["Superviseur général"]

        hier["ctr_sup"] = ctr_sup_map

        for agt, ctr in hier["agent_ctr"].items():
            hier["agent_sup"][agt] = ctr_sup_map.get(ctr, "Sans superviseur")

        ctrs_par_sup = defaultdict(list)
        for ctr, sup in ctr_sup_map.items():
            ctrs_par_sup[sup].append(ctr)
        hier["controleurs"] = {s: sorted(c) for s, c in ctrs_par_sup.items()}

        print(f"[INFO] Hiérarchie : {len(hier['superviseurs'])} SUP | "
              f"{len(hier['ctr_sup'])} CTR | {len(hier['agent_ctr'])} AGT")

    except Exception as e:
        print(f"[ERREUR] Hiérarchie : {e}")
        import traceback; traceback.print_exc()

    _hier_cache      = hier
    _hier_cache_time = time.time()
    return hier

def enrich(itw):
    hier   = get_hierarchie()
    agent  = itw.get("ResponsibleName", "Inconnu")
    status = itw.get("Status", "")
    dt     = parse_dt(itw.get("LastEntryDate", ""))
    ctr    = hier["agent_ctr"].get(agent, "Sans contrôleur")
    sup    = hier["agent_sup"].get(agent, hier["ctr_sup"].get(ctr, "Sans superviseur"))
    return {
        "id":         itw.get("InterviewId", ""),
        "key":        itw.get("Key", ""),
        "agent":      agent,
        "controleur": ctr,
        "superviseur":sup,
        "status":     status,
        "status_fr":  STATUS_FR.get(status, status),
        "date":       dt.date().isoformat() if dt else None,
        "semaine":    f"{dt.isocalendar()[0]}-S{dt.isocalendar()[1]:02d}" if dt else None,
        "erreurs":    itw.get("ErrorsCount", 0),
        "non_rep":    itw.get("NumberOfUnansweredQuestions", 0),
        "complet":    itw.get("ErrorsCount", 0) == 0,
        "val_sup":    status in ["ApprovedBySupervisor", "ApprovedByHeadquarters"],
        "val_hq":     status == "ApprovedByHeadquarters",
        "rejete":     status in ["RejectedBySupervisor", "RejectedByHeadquarters"],
        "attente":    status in ["Completed", "ApprovedBySupervisor"],
        "assign_id":  str(itw.get("AssignmentId", "")),
    }

def filtrer(interviews, superviseur=None, controleur=None, agent=None):
    if agent:       return [i for i in interviews if i["agent"]       == agent]
    if controleur:  return [i for i in interviews if i["controleur"]  == controleur]
    if superviseur: return [i for i in interviews if i["superviseur"] == superviseur]
    return interviews

# ══════════════════════════════════════════════════════════════
# ROUTES API — TOUTES AVANT LE CATCH-ALL FRONTEND
# ══════════════════════════════════════════════════════════════

class LoginRequest(BaseModel):
    username: str
    password: str

@app.post("/api/login")
def login(req: LoginRequest):
    username = req.username.strip()
    password = req.password.strip()
    try:
        url = f"{SS_URL}/{SS_WORKSPACE}/api/v1/supervisors"
        r   = requests.get(url, params={"limit": 1}, headers=HEADERS,
                           auth=(username, password), timeout=10)
        if r.status_code == 401:
            raise HTTPException(status_code=401, detail="Identifiant ou mot de passe incorrect")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Impossible de contacter Survey Solutions : {e}")

    h      = get_hierarchie()
    role   = "admin"
    filtre = {"superviseur": None, "controleur": None, "agent": None}

    if username.lower() == SS_USER.lower():
        role = "admin"
    elif username in h["superviseurs"]:
        role = "superviseur"
        filtre["superviseur"] = username
    elif username in h["ctr_sup"]:
        role = "controleur"
        filtre["superviseur"] = h["ctr_sup"].get(username)
        filtre["controleur"]  = username
    elif username in h["agent_ctr"]:
        role = "agent"
        ctr  = h["agent_ctr"][username]
        filtre["superviseur"] = h["agent_sup"].get(username)
        filtre["controleur"]  = ctr
        filtre["agent"]       = username
    else:
        role = "admin"

    return {"ok": True, "username": username, "role": role, "filtre": filtre,
            "message": f"Bienvenue, {username} ({role})"}

@app.get("/api/hierarchie")
def hierarchie():
    h = get_hierarchie()
    return {"superviseurs": h["superviseurs"], "controleurs": h["controleurs"],
            "agents": h["agents"], "ctr_sup": h["ctr_sup"],
            "agent_ctr": h["agent_ctr"], "agent_sup": h["agent_sup"]}

@app.get("/api/resume")
def resume(superviseur: Optional[str]=Query(None),
           controleur:  Optional[str]=Query(None),
           agent:       Optional[str]=Query(None)):
    all_itw    = [enrich(i) for i in all_pages("v1/interviews", "Interviews")]
    interviews = filtrer(all_itw, superviseur, controleur, agent)
    total      = len(interviews)
    today      = datetime.now(timezone.utc).date().isoformat()
    taux_rejet = round(sum(1 for i in interviews if i["rejete"])/total*100,1) if total else 0
    alertes    = []
    if taux_rejet > 25: alertes.append(f"Taux de rejet élevé : {taux_rejet}%")
    suspects = sum(1 for i in interviews if i["erreurs"]>0 or i["rejete"])
    if suspects: alertes.append(f"{suspects} interview(s) suspecte(s)")
    return {"total": total, "objectif": OBJECTIF_TOTAL,
            "taux": round(total/OBJECTIF_TOTAL*100,1) if OBJECTIF_TOTAL else 0,
            "aujourd_hui": sum(1 for i in interviews if i["date"]==today),
            "val_hq":  sum(1 for i in interviews if i["val_hq"]),
            "attente": sum(1 for i in interviews if i["attente"]),
            "rejetes": sum(1 for i in interviews if i["rejete"]),
            "taux_rejet": taux_rejet, "alertes": alertes}

@app.get("/api/avancement")
def avancement(superviseur: Optional[str]=Query(None),
               controleur:  Optional[str]=Query(None),
               agent:       Optional[str]=Query(None)):
    all_itw    = [enrich(i) for i in all_pages("v1/interviews","Interviews")]
    interviews = filtrer(all_itw, superviseur, controleur, agent)
    today, total = datetime.now(timezone.utc).date().isoformat(), len(interviews)
    par_jour, par_semaine = defaultdict(int), defaultdict(int)
    par_agent = defaultdict(lambda:{"total":0,"val_hq":0,"controleur":"","superviseur":""})
    par_ctr   = defaultdict(lambda:{"total":0,"completees":0,"val_hq":0,"superviseur":""})
    par_sup   = defaultdict(lambda:{"total":0,"completees":0,"val_hq":0})
    for i in interviews:
        if i["date"]:    par_jour[i["date"]] += 1
        if i["semaine"]: par_semaine[i["semaine"]] += 1
        a,c,s = i["agent"],i["controleur"],i["superviseur"]
        par_agent[a]["total"]+=1; par_agent[a]["val_hq"]+=1 if i["val_hq"] else 0
        par_agent[a]["controleur"]=c; par_agent[a]["superviseur"]=s
        par_ctr[c]["total"]+=1; par_ctr[c]["completees"]+=1 if i["complet"] else 0
        par_ctr[c]["val_hq"]+=1 if i["val_hq"] else 0; par_ctr[c]["superviseur"]=s
        par_sup[s]["total"]+=1; par_sup[s]["completees"]+=1 if i["complet"] else 0
        par_sup[s]["val_hq"]+=1 if i["val_hq"] else 0
    cumul,running=[],0
    for d in sorted(par_jour):
        running+=par_jour[d]
        cumul.append({"date":d,"cumul":running,"journalier":par_jour[d]})
    return {"total":total,"objectif":OBJECTIF_TOTAL,
            "taux_global":round(total/OBJECTIF_TOTAL*100,1) if OBJECTIF_TOTAL else 0,
            "complets":sum(1 for i in interviews if i["complet"]),
            "aujourd_hui":par_jour.get(today,0),"obj_jour":OBJECTIF_PAR_JOUR,
            "taux_jour":round(par_jour.get(today,0)/OBJECTIF_PAR_JOUR*100,1),
            "moyenne_jour":round(total/max(len(par_jour),1),1),
            "par_jour":[{"date":d,"count":c} for d,c in sorted(par_jour.items())],
            "par_semaine":[{"s":s,"count":c} for s,c in sorted(par_semaine.items())],
            "par_agent":sorted([{"agent":a,"total":v["total"],"val_hq":v["val_hq"],
                "controleur":v["controleur"],"superviseur":v["superviseur"]}
                for a,v in par_agent.items()],key=lambda x:-x["total"]),
            "par_controleur":[{"controleur":c,"total":v["total"],"completees":v["completees"],
                "val_hq":v["val_hq"],"superviseur":v["superviseur"]} for c,v in par_ctr.items()],
            "par_superviseur":[{"superviseur":s,"total":v["total"],"completees":v["completees"],
                "val_hq":v["val_hq"]} for s,v in par_sup.items()],
            "evolution":cumul}

@app.get("/api/qualite")
def qualite(superviseur: Optional[str]=Query(None),
            controleur:  Optional[str]=Query(None),
            agent:       Optional[str]=Query(None)):
    all_itw    = [enrich(i) for i in all_pages("v1/interviews","Interviews")]
    interviews = filtrer(all_itw,superviseur,controleur,agent)
    total      = len(interviews) or 1
    suspects=[{"id":i["id"][:8]+"...","agent":i["agent"],"controleur":i["controleur"],
        "statut":i["status_fr"],"date":i["date"],"erreurs":i["erreurs"],"non_rep":i["non_rep"],
        "raison":"Erreurs" if i["erreurs"]>0 else "Rejeté"}
        for i in interviews if i["erreurs"]>0 or i["rejete"]]
    rejet_ctr=defaultdict(lambda:{"total":0,"rejets":0,"superviseur":""})
    for i in interviews:
        c=i["controleur"]; rejet_ctr[c]["total"]+=1
        rejet_ctr[c]["rejets"]+=1 if i["rejete"] else 0
        rejet_ctr[c]["superviseur"]=i["superviseur"]
    rejets=sorted([{"controleur":c,"superviseur":v["superviseur"],"total":v["total"],
        "rejets":v["rejets"],"taux":round(v["rejets"]/v["total"]*100,1) if v["total"] else 0}
        for c,v in rejet_ctr.items()],key=lambda x:-x["taux"])
    scores=defaultdict(lambda:{"total":0,"ok":0,"rejets":0,"erreurs":0,"controleur":"","superviseur":""})
    for i in interviews:
        a=i["agent"]; scores[a]["total"]+=1; scores[a]["ok"]+=1 if i["val_hq"] else 0
        scores[a]["rejets"]+=1 if i["rejete"] else 0; scores[a]["erreurs"]+=i["erreurs"]
        scores[a]["controleur"]=i["controleur"]; scores[a]["superviseur"]=i["superviseur"]
    scores_list=[]
    for ag,v in scores.items():
        t=v["total"] or 1; s=max(0,min(100,round(v["ok"]/t*100-v["rejets"]/t*50,1)))
        scores_list.append({"agent":ag,"controleur":v["controleur"],"superviseur":v["superviseur"],
            "total":v["total"],"valides":v["ok"],"rejets":v["rejets"],"score":s,
            "niveau":"Excellent" if s>=80 else "Moyen" if s>=50 else "Faible"})
    scores_list.sort(key=lambda x:-x["score"])
    alertes=[]
    for r in rejets:
        if r["taux"]>30: alertes.append({"type":"danger","msg":f"Rejet élevé — {r['controleur']} : {r['taux']}%"})
    for s in scores_list:
        if s["score"]<50: alertes.append({"type":"warning","msg":f"Score faible — {s['agent']} : {s['score']}/100"})
    if suspects: alertes.append({"type":"info","msg":f"{len(suspects)} interview(s) suspecte(s)"})
    return {"taux_rejet":round(sum(1 for i in interviews if i["rejete"])/total*100,1),
        "nb_suspects":len(suspects),"suspects":suspects,"rejet_ctr":rejets,
        "scores":scores_list,"alertes":alertes}

@app.get("/api/performance")
def performance(superviseur: Optional[str]=Query(None),
                controleur:  Optional[str]=Query(None),
                agent:       Optional[str]=Query(None)):
    all_itw    = [enrich(i) for i in all_pages("v1/interviews","Interviews")]
    interviews = filtrer(all_itw,superviseur,controleur,agent)
    agents=defaultdict(lambda:{"total":0,"complets":0,"val_sup":0,"val_hq":0,
        "rejets":0,"jours":set(),"controleur":"","superviseur":""})
    for i in interviews:
        a=i["agent"]; agents[a]["total"]+=1; agents[a]["complets"]+=1 if i["complet"] else 0
        agents[a]["val_sup"]+=1 if i["val_sup"] else 0; agents[a]["val_hq"]+=1 if i["val_hq"] else 0
        agents[a]["rejets"]+=1 if i["rejete"] else 0
        agents[a]["controleur"]=i["controleur"]; agents[a]["superviseur"]=i["superviseur"]
        if i["date"]: agents[a]["jours"].add(i["date"])
    perf=[]
    for ag,v in agents.items():
        t=v["total"] or 1; j=len(v["jours"]) or 1
        prod=round(v["total"]/j/OBJECTIF_PAR_JOUR*100,1)
        perf.append({"agent":ag,"controleur":v["controleur"],"superviseur":v["superviseur"],
            "total":v["total"],"complets":v["complets"],"val_sup":v["val_sup"],
            "val_hq":v["val_hq"],"rejets":v["rejets"],"jours":j,"moy_jour":round(v["total"]/j,1),
            "taux_comp":round(v["complets"]/t*100,1),"taux_val":round(v["val_hq"]/t*100,1),
            "taux_rejet":round(v["rejets"]/t*100,1),"productivite":prod,
            "statut":"Bon" if prod>=100 else "Moyen" if prod>=70 else "Faible"})
    perf.sort(key=lambda x:-x["productivite"])
    return {"agents":perf,"faibles":[a for a in perf if a["statut"]=="Faible"],
        "moy_jour":round(sum(a["moy_jour"] for a in perf)/len(perf),1) if perf else 0}

@app.get("/api/operations")
def operations(superviseur: Optional[str]=Query(None),
               controleur:  Optional[str]=Query(None),
               agent:       Optional[str]=Query(None)):
    all_itw    = [enrich(i) for i in all_pages("v1/interviews","Interviews")]
    interviews = filtrer(all_itw,superviseur,controleur,agent)
    assignments= all_pages("v1/assignments","Assignments")
    assign_ids = {i["assign_id"] for i in interviews}
    restants   = sum(1 for a in assignments
        if str(a.get("Id")) not in assign_ids and not a.get("Archived",False))
    charge=defaultdict(lambda:{"total":0,"attente":0,"valides":0,"rejetes":0,"superviseur":""})
    for i in interviews:
        c=i["controleur"]; charge[c]["total"]+=1
        charge[c]["attente"]+=1 if i["attente"] else 0
        charge[c]["valides"]+=1 if i["val_hq"] else 0
        charge[c]["rejetes"]+=1 if i["rejete"] else 0
        charge[c]["superviseur"]=i["superviseur"]
    statuts=defaultdict(int)
    for i in interviews: statuts[i["status_fr"]]+=1
    return {"total_assign":len(assignments),"restants":restants,
            "attente":sum(1 for i in interviews if i["attente"]),
            "rejetes":sum(1 for i in interviews if i["rejete"]),
            "charge":sorted([{"controleur":c,"superviseur":v["superviseur"],"total":v["total"],
                "attente":v["attente"],"valides":v["valides"],"rejetes":v["rejetes"]}
                for c,v in charge.items()],key=lambda x:-x["total"]),
            "statuts":[{"statut":s,"count":c}
                for s,c in sorted(statuts.items(),key=lambda x:-x[1])]}

# ══════════════════════════════════════════════════════════════
# FRONTEND STATIQUE — DOIT ÊTRE EN DERNIER
# ══════════════════════════════════════════════════════════════
_dist = pathlib.Path(__file__).parent.parent / "frontend" / "dist"
if _dist.exists():
    app.mount("/assets", StaticFiles(directory=str(_dist / "assets")), name="assets")

# ── Seule modification : ajout du header ngrok-skip-browser-warning ──
# Cela évite que ngrok affiche sa page d'avertissement intermédiaire
# qui bloque le chargement des fichiers JS/CSS du frontend
@app.get("/{full_path:path}", include_in_schema=False)
def serve_frontend(full_path: str = ""):
    index = pathlib.Path(__file__).parent.parent / "frontend" / "dist" / "index.html"
    if index.exists():
        return FileResponse(
            str(index),
            headers={"ngrok-skip-browser-warning": "true"}
        )
    return {"error": "Frontend non compilé — lancer npm run build dans frontend/"}