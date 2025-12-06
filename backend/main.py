from fastapi import FastAPI, HTTPException, Body, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from typing import List
import random
import string
import os
import uuid
from datetime import datetime
import re
from passlib.context import CryptContext
from bson import ObjectId

from database import patient_collection, user_collection, db
from models import (
    NewPatient,
    PatientInDB,
    ReceptionistEncounter,
    Demographics,
    ContactInfo,
    EmergencyContact,
    History,
    InitialComplaint,
    NewUser,
    UserInDB,
    ALLOWED_ROLES,
    InvestigationsModel,
    DoctorEncounterModel,
)

app = FastAPI()


@app.post("/evaluate-reading")
async def evaluate_reading(payload: dict = Body(...)):
    """Evaluate a clinical reading and return a severity color.
    Expected payload: { field: str, value: str, unit?: str, registration_id?: str }
    Only evaluates explicitly numeric fields (BP, pulse, sugar, IOP, SpO2, etc).
    Returns no severity for free-text fields (complaint, medical condition, etc).
    """
    import json

    field = (payload.get("field") or "").strip().lower()
    value_raw = (payload.get("value") or "").strip()

    # Return no evaluation for empty values
    if not value_raw:
        return {"severity": None, "score": 0, "message": ""}

    # load env-configured thresholds and external API settings
    EVAL_API_URL = os.getenv("EVAL_API_URL")
    EVAL_API_KEY = os.getenv("EVAL_API_KEY")
    thresholds = {}
    try:
        t = os.getenv("EVAL_THRESHOLDS")
        if t:
            thresholds = json.loads(t)
    except Exception:
        thresholds = {}

    # Forward to external evaluator if configured (best-effort)
    if EVAL_API_URL:
        try:
            try:
                import httpx
                headers = {"Content-Type": "application/json"}
                if EVAL_API_KEY:
                    headers["Authorization"] = f"Bearer {EVAL_API_KEY}"
                r = httpx.post(EVAL_API_URL, json={"field": field, "value": value_raw}, headers=headers, timeout=5.0)
                if r.status_code == 200:
                    jr = r.json()
                    if jr.get("severity"):
                        return {"severity": jr.get("severity"), "score": jr.get("score", 0), "message": jr.get("message", "")}
            except Exception:
                try:
                    import requests
                    headers = {"Content-Type": "application/json"}
                    if EVAL_API_KEY:
                        headers["Authorization"] = f"Bearer {EVAL_API_KEY}"
                    r = requests.post(EVAL_API_URL, json={"field": field, "value": value_raw}, headers=headers, timeout=5.0)
                    if r.status_code == 200:
                        jr = r.json()
                        if jr.get("severity"):
                            return {"severity": jr.get("severity"), "score": jr.get("score", 0), "message": jr.get("message", "")}
                except Exception:
                    pass
        except Exception:
            pass

    # local fallback evaluation
    def parse_number(s: str):
        """Extract the first numeric value from a string (handles commas, spaces)."""
        # Remove commas and extra spaces
        cleaned = s.replace(",", "").replace(" ", "")
        m = re.search(r"-?\d+(?:\.\d+)?", cleaned)
        return float(m.group(0)) if m else None

    def apply_thresholds_for_key(key: str, numeric: float = None, systolic: int = None):
        cfg = thresholds.get(key) if isinstance(thresholds, dict) else None
        if not cfg:
            return None
        # BP-like structure
        if systolic is not None and isinstance(cfg.get("systolic"), dict):
            s_cfg = cfg.get("systolic")
            if systolic >= s_cfg.get("red", 9999):
                return ("red", f"High systolic {systolic}")
            if systolic >= s_cfg.get("yellow", 9999):
                return ("yellow", f"Elevated systolic {systolic}")
            return ("green", f"Systolic {systolic}")
        # generic numeric thresholds
        if numeric is not None and isinstance(cfg.get("red"), (int, float)):
            if numeric >= cfg.get("red"):
                return ("red", f"High value ({numeric})")
            if numeric >= cfg.get("yellow"):
                return ("yellow", f"Elevated value ({numeric})")
            return ("green", f"Value {numeric}")
        return None

    # Try to match a key in thresholds by first token
    key_token = field.split()[0] if field else ""

    severity = None
    message = ""

    # === NUMERIC FIELDS ONLY ===
    # BP special handling (systolic/diastolic)
    if "bp" in field or "blood" in field or "pressure" in field:
        m = re.search(r"(\d{2,3})(?:\s*/\s*(\d{2,3}))?", value_raw)
        if m:
            syst = int(m.group(1))
            thr = apply_thresholds_for_key(key_token, systolic=syst)
            if thr:
                return {"severity": thr[0], "score": 0, "message": thr[1]}
            # fallback local rules
            if syst >= 160:
                severity = "red"
                message = f"High systolic BP ({syst})"
            elif syst >= 140:
                severity = "yellow"
                message = f"Elevated systolic BP ({syst})"
            else:
                severity = "green"
                message = f"Systolic BP {syst}"
        else:
            # Cannot parse BP, no color
            return {"severity": None, "score": 0, "message": ""}

    elif "pulse" in field or "heart" in field or "bpm" in field:
        v = parse_number(value_raw)
        if v is None:
            return {"severity": None, "score": 0, "message": ""}
        thr = apply_thresholds_for_key(key_token, numeric=v)
        if thr:
            return {"severity": thr[0], "score": 0, "message": thr[1]}
        if v >= 120:
            severity = "red"; message = f"Tachycardia ({v} bpm)"
        elif v >= 100:
            severity = "yellow"; message = f"High pulse ({v} bpm)"
        else:
            severity = "green"; message = f"Pulse {v} bpm"

    elif any(x in field for x in ["sugar", "glucose", "bs", "blood sugar"]):
        v = parse_number(value_raw)
        if v is None:
            return {"severity": None, "score": 0, "message": ""}
        thr = apply_thresholds_for_key(key_token, numeric=v)
        if thr:
            return {"severity": thr[0], "score": 0, "message": thr[1]}
        if v >= 200:
            severity = "red"; message = f"High blood sugar ({v})"
        elif v >= 140:
            severity = "yellow"; message = f"Elevated blood sugar ({v})"
        else:
            severity = "green"; message = f"Blood sugar {v}"

    elif "iop" in field or "intra" in field:
        v = parse_number(value_raw)
        if v is None:
            return {"severity": None, "score": 0, "message": ""}
        thr = apply_thresholds_for_key(key_token, numeric=v)
        if thr:
            return {"severity": thr[0], "score": 0, "message": thr[1]}
        if v > 25:
            severity = "red"; message = f"High IOP ({v})"
        elif v >= 21:
            severity = "yellow"; message = f"Borderline IOP ({v})"
        else:
            severity = "green"; message = f"IOP {v}"

    elif "spo2" in field or "oxygen" in field or "spo" in field:
        v = parse_number(value_raw)
        if v is None:
            return {"severity": None, "score": 0, "message": ""}
        thr = apply_thresholds_for_key(key_token, numeric=v)
        if thr:
            return {"severity": thr[0], "score": 0, "message": thr[1]}
        if v < 90:
            severity = "red"; message = f"Low SpO2 ({v}%)"
        elif v < 95:
            severity = "yellow"; message = f"Mildly low SpO2 ({v}%)"
        else:
            severity = "green"; message = f"SpO2 {v}%"

    else:
        # For unknown fields, only evaluate if the value contains a number
        v = parse_number(value_raw)
        if v is None:
            # No number found, return no evaluation (no color) for free-text fields
            return {"severity": None, "score": 0, "message": ""}
        # If a number is found, apply thresholds or generic rules
        thr = apply_thresholds_for_key(key_token, numeric=v)
        if thr:
            return {"severity": thr[0], "score": 0, "message": thr[1]}
        # Generic numeric rules (used when no specific thresholds exist).
        # Default behavior: treat values >=200 as red, >=100 as yellow, else green.
        # These are conservative defaults and can be overridden by EVAL_THRESHOLDS env var.
        if v >= 200:
            severity = "red"; message = f"High value ({v})"
        elif v >= 100:
            severity = "yellow"; message = f"Elevated value ({v})"
        else:
            severity = "green"; message = f"Value {v}"

    return {"severity": severity, "score": 0, "message": message}


@app.get("/health")
def health_check():
    return {"status": "ok"}


def _parse_encounter_date(enc: dict):
    d = enc.get("date") or enc.get("encounterDate") or enc.get("timestamp")
    if d is None:
        return None
    try:
        if isinstance(d, str):
            # Try ISO parse
            from dateutil import parser
            return parser.parse(d)
        return d
    except Exception:
        return None


@app.get("/api/analytics/patient/{reg_id}/iop-trend")
def patient_iop_trend(reg_id: str, limit: int = 12):
    """Return patient's IOP trend from their encounters (most recent first).
    Response: [{date: 'YYYY-MM-DD', od: <num>|null, os: <num>|null}, ...]
    """
    p = patient_collection.find_one({"registrationId": reg_id})
    if not p:
        return []
    encs = p.get("encounters") or []
    rows = []
    for e in encs:
        dt = _parse_encounter_date(e)
        od = None
        os = None
        try:
            od = e.get("vitals", {}).get("iop", {}).get("od") if isinstance(e.get("vitals"), dict) else None
            os = e.get("vitals", {}).get("iop", {}).get("os") if isinstance(e.get("vitals"), dict) else None
        except Exception:
            od = None; os = None
        rows.append({"date": dt, "od": od, "os": os})
    # filter out entries with no date
    rows = [r for r in rows if r["date"] is not None]
    rows.sort(key=lambda x: x["date"], reverse=True)
    out = []
    for r in rows[:limit][::-1]:
        out.append({"date": r["date"].date().isoformat(), "od": r["od"], "os": r["os"]})
    return out


@app.get("/api/analytics/patient/{reg_id}/visual-acuity")
def patient_visual_acuity(reg_id: str, limit: int = 12):
    """Return patient's visual acuity entries.
    Response: [{date: 'YYYY-MM-DD', od: <num>|null, os: <num>|null, odText: '', osText: ''}, ...]
    """
    p = patient_collection.find_one({"registrationId": reg_id})
    if not p:
        return []
    encs = p.get("encounters") or []
    rows = []
    for e in encs:
        dt = _parse_encounter_date(e)
        va = e.get("visualAcuity") or {}
        od = None; os = None; odText = None; osText = None
        try:
            od = va.get("od") if isinstance(va, dict) else None
            os = va.get("os") if isinstance(va, dict) else None
            odText = va.get("odText") or (str(od) if od is not None else None)
            osText = va.get("osText") or (str(os) if os is not None else None)
        except Exception:
            pass
        rows.append({"date": dt, "od": od, "os": os, "odText": odText, "osText": osText})
    rows = [r for r in rows if r["date"] is not None]
    rows.sort(key=lambda x: x["date"], reverse=True)
    out = []
    for r in rows[:limit][::-1]:
        out.append({"date": r["date"].date().isoformat(), "od": r["od"], "os": r["os"], "odText": r.get("odText") or "--", "osText": r.get("osText") or "--"})
    return out


@app.get("/api/analytics/patient/{reg_id}/visits")
def patient_visits(reg_id: str):
    """Return timeline of the patient's visits (dates).
    Count unique dates only (one visit per day, regardless of how many encounters).
    Response: [{date: 'YYYY-MM-DD', visits: 1}, ...]
    """
    p = patient_collection.find_one({"registrationId": reg_id})
    if not p:
        return []
    encs = p.get("encounters") or []
    dates_set = set()
    for e in encs:
        dt = _parse_encounter_date(e)
        if dt:
            dates_set.add(dt.date().isoformat())
    # collapse by month for easy charting, count unique visit dates per month
    from collections import Counter
    months = Counter([d[:7] for d in dates_set])
    out = []
    for m, cnt in sorted(months.items()):
        out.append({"month": m, "visits": cnt})
    return out


@app.get("/api/analytics/patient/{reg_id}/iop-distribution")
def patient_iop_distribution(reg_id: str):
    """Return raw IOP readings for histogramming: {iops: [numbers]}
    """
    p = patient_collection.find_one({"registrationId": reg_id})
    if not p:
        return {"iops": []}
    encs = p.get("encounters") or []
    vals = []
    for e in encs:
        try:
            od = e.get("vitals", {}).get("iop", {}).get("od")
            os = e.get("vitals", {}).get("iop", {}).get("os")
            if od is not None:
                vals.append(float(od))
            if os is not None:
                vals.append(float(os))
        except Exception:
            continue
    return {"iops": vals}


@app.get("/api/analytics/patient/{reg_id}/procedures")
def patient_procedures_timeline(reg_id: str):
    """Return procedures/interventions timeline for patient.
    Response: [{date: 'YYYY-MM-DD', procedures: [<names>]}, ...]
    """
    p = patient_collection.find_one({"registrationId": reg_id})
    if not p:
        return []
    encs = p.get("encounters") or []
    out = []
    for e in encs:
        dt = _parse_encounter_date(e)
        if not dt:
            continue
        procs = e.get("procedures") or e.get("operations") or []
        # normalize to list of strings
        try:
            procs_list = [str(x) for x in procs] if isinstance(procs, (list, tuple)) else [str(procs)]
        except Exception:
            procs_list = []
        out.append({"date": dt.date().isoformat(), "procedures": procs_list})
    out.sort(key=lambda x: x["date"])
    return out

# --- CORS Middleware ---
# For local development allow all origins to avoid CORS blocking from various dev servers.
# Narrow this before deploying to production.
origins = ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def generate_registration_id():
    """Generates a random registration ID."""
    prefix = "REG"
    year = "2025"
    random_part = ''.join(random.choices(string.digits, k=6))
    return f"{prefix}-{year}-{random_part}"

def sanitize(obj):
    """Convert MongoDB ObjectId and datetime objects to JSON-serializable types."""
    if isinstance(obj, dict):
        out = {}
        for k, v in obj.items():
            if k == '_id' and isinstance(v, ObjectId):
                out['id'] = str(v)
            elif isinstance(v, ObjectId):
                out[k] = str(v)
            elif isinstance(v, datetime):
                out[k] = v.isoformat()
            else:
                out[k] = sanitize(v)
        return out
    elif isinstance(obj, list):
        return [sanitize(x) for x in obj]
    elif isinstance(obj, datetime):
        return obj.isoformat()
    else:
        return obj

@app.get("/")
def read_root():
    return {"message": "Welcome to the EMR Dashboard API"}

# --- API Endpoints ---

@app.post("/patients/new", response_model=PatientInDB)
async def create_new_patient(patient_data: NewPatient = Body(...)):
    """
    Creates a new patient record. Used by receptionists.
    """
    details = patient_data.patientDetails

    # Validate required fields
    if not all([details.name, details.password, details.phone]):
        raise HTTPException(status_code=400, detail="Name, password, and phone are required fields.")

    # Separate emergency contact info
    emergency_parts = details.emergencyContact.split('-', 1)
    emergency_name = emergency_parts[0].strip() if emergency_parts else ""
    emergency_phone = emergency_parts[1].strip() if len(emergency_parts) > 1 else ""

    # --- Duplicate checks ---
    # If an email is provided, ensure it's not already registered (case-insensitive)
    email = (details.email or "").strip()
    if email:
        # Use a case-insensitive regex match on contactInfo.email
        escaped = re.escape(email)
        existing_by_email = patient_collection.find_one({"contactInfo.email": {"$regex": f"^{escaped}$", "$options": "i"}})
        if existing_by_email:
            raise HTTPException(status_code=409, detail="A patient with this email already exists.")

    # Construct the document to be saved in the database
    patient_dict = {
        "name": details.name,
        "demographics": Demographics(
            age=int(details.age) if details.age.isdigit() else 0,
            sex=details.sex,
            bloodType=details.bloodType
        ).model_dump(),
        "contactInfo": ContactInfo(
            phone=details.phone,
            email=details.email,
            address=details.address
        ).model_dump(),
        "emergencyContact": EmergencyContact(
            name=emergency_name,
            phone=emergency_phone
        ).model_dump(),
        "allergies": [s.strip() for s in details.allergies.split(',') if s.strip()],
        "history": History(
            **patient_data.presentingComplaints.history.model_dump(),
            medical=patient_data.medicalHistory.medical,
            surgical=patient_data.medicalHistory.surgical,
            family=patient_data.medicalHistory.familyHistory
        ).model_dump(),
        # Persist any drug/medication history supplied by the receptionist form.
        "drugHistory": patient_data.drugHistory if hasattr(patient_data, 'drugHistory') else {},
    }

    # Hash the password
    hashed_password = pwd_context.hash(details.password)
    patient_dict["hashed_password"] = hashed_password

    # Generate a unique registration ID
    patient_dict["registrationId"] = generate_registration_id()
    # Creation timestamp
    patient_dict["created_at"] = datetime.utcnow().isoformat()

    # Create the initial encounter from the receptionist's data
    initial_encounter = ReceptionistEncounter(
        doctor="Reception",
        presentingComplaints=patient_data.presentingComplaints.complaints
    )
    patient_dict["encounters"] = [initial_encounter.model_dump()]

    # Insert into the database
    new_patient = patient_collection.insert_one(patient_dict)

    # Retrieve the newly created document to return it
    created_patient = patient_collection.find_one({"_id": new_patient.inserted_id})

    if created_patient:
        # Normalize history year fields so Pydantic validators that expect the
        # alias `year` will find the value. Some parts of the code/db store
        # the field as `diagnosedYear` or `procedureYear` which causes
        # validation errors when building `PatientInDB`.
        hist = created_patient.get("history") or {}
        # medical items: diagnosedYear -> year
        for m in hist.get("medical", []):
            if isinstance(m, dict) and "diagnosedYear" in m and "year" not in m:
                m["year"] = m.pop("diagnosedYear")
        # surgical items: procedureYear -> year
        for s in hist.get("surgical", []):
            if isinstance(s, dict) and "procedureYear" in s and "year" not in s:
                s["year"] = s.pop("procedureYear")

        created_patient["history"] = hist

        # Build a sanitized payload matching PatientInDB to avoid validation
        # errors caused by unexpected/missing keys in the raw DB document.
        sanitized = {
            "_id": created_patient.get("_id"),
            "registrationId": created_patient.get("registrationId"),
            "name": created_patient.get("name"),
            "hashed_password": created_patient.get("hashed_password") or created_patient.get("hashedPassword") or "",
            "demographics": created_patient.get("demographics") or {},
            "contactInfo": created_patient.get("contactInfo") or {},
            "emergencyContact": created_patient.get("emergencyContact") or {},
            "allergies": created_patient.get("allergies") or [],
            "documents_id": created_patient.get("documents_id") or [],
            "documents": created_patient.get("documents") or [],
            "drugHistory": created_patient.get("drugHistory"),
            "doctor": created_patient.get("doctor"),
            "history": created_patient.get("history") or {},
            "encounters": created_patient.get("encounters") or [],
        }

        return PatientInDB(**sanitized)
    
    raise HTTPException(status_code=500, detail="Failed to create patient.")


@app.post("/users/new", response_model=UserInDB)
async def create_new_user(user_data: NewUser = Body(...)):
    """
    Creates a new user account. Roles must be one of the ALLOWED_ROLES.
    """
    username = (user_data.username or "").strip()
    role = (user_data.role or "").strip().upper()

    if not username or not user_data.password:
        raise HTTPException(status_code=400, detail="username and password are required")

    if role not in ALLOWED_ROLES:
        raise HTTPException(status_code=400, detail=f"role must be one of: {', '.join(sorted(ALLOWED_ROLES))}")

    # Check uniqueness
    if user_collection.find_one({"username": username}):
        raise HTTPException(status_code=409, detail="username already exists")

    hashed = pwd_context.hash(user_data.password)

    user_doc = {
        "username": username,
        "full_name": user_data.full_name or "",
        "hashed_password": hashed,
        "role": role,
        "created_at": __import__('datetime').datetime.utcnow(),
    }

    res = user_collection.insert_one(user_doc)
    created = user_collection.find_one({"_id": res.inserted_id})
    if created:
        return UserInDB(**created)

    raise HTTPException(status_code=500, detail="Failed to create user")



@app.post("/auth/login")
async def login(credentials: dict = Body(...)):
    """Simple login endpoint: accepts { username, password, role? } and returns basic user info on success.
    If a role is provided, the endpoint ensures the stored user role matches the requested role.
    This is minimal and does not issue JWTs yet — it returns 200 with username and role.
    """
    username = (credentials.get("username") or "").strip()
    password = credentials.get("password") or ""
    requested_role = (credentials.get("role") or "").strip().upper()

    if not username or not password:
        raise HTTPException(status_code=400, detail="username and password required")

    user = user_collection.find_one({"username": username})
    if not user:
        raise HTTPException(status_code=401, detail="invalid credentials")

    # Verify password
    if not pwd_context.verify(password, user.get("hashed_password", "")):
        raise HTTPException(status_code=401, detail="invalid credentials")

    stored_role = (user.get("role") or "").strip().upper()
    if requested_role:
        # If user supplied a role during sign-in, ensure it matches the stored role
        if requested_role != stored_role:
            raise HTTPException(status_code=401, detail="role does not match credentials")

    # Return basic user info (no token yet)
    return {
        "username": user.get("username"),
        "full_name": user.get("full_name"),
        "role": stored_role
    }



@app.post("/patients/{registration_id}/documents")
async def upload_patient_documents(registration_id: str, files: list[UploadFile] = File(...), uploaded_by: str = Form(None)):
    """Upload one or more files and attach them to the patient document identified by registration_id.
    Files are saved under backend/uploads/{registration_id}/ and metadata is pushed into patient.documents.
    """
    # Find the patient
    patient = patient_collection.find_one({"registrationId": registration_id})
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    upload_root = os.path.join(os.getcwd(), 'backend', 'uploads', registration_id)
    os.makedirs(upload_root, exist_ok=True)

    saved_docs = []
    for f in files:
        # safe filename generation
        file_id = str(uuid.uuid4())
        filename = f.filename
        _, ext = os.path.splitext(filename)
        safe_name = f"{file_id}{ext}"
        path = os.path.join(upload_root, safe_name)

        # write file to disk
        with open(path, 'wb') as out_file:
            content = await f.read()
            out_file.write(content)

        # build metadata
        metadata = {
            "id": file_id,
            "name": filename,
            "stored_name": safe_name,
            "path": path,
            "size": len(content),
            "type": ext.lower().lstrip('.'),
            "uploadedDate": datetime.utcnow().isoformat(),
            "uploadedBy": uploaded_by or "Reception",
        }

        # push into DB
        patient_collection.update_one({"registrationId": registration_id}, {"$push": {"documents": metadata}})
        saved_docs.append(metadata)

    return {"saved": saved_docs}


@app.get("/patients/{registration_id}/documents")
async def get_patient_documents(registration_id: str):
    """Return stored document metadata for a given patient registration id."""
    patient = patient_collection.find_one({"registrationId": registration_id}, {"documents": 1})
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    docs = patient.get("documents") or []
    # sanitize documents for JSON
    def sanitize(obj):
        if isinstance(obj, dict):
            out = {}
            for k, v in obj.items():
                if isinstance(v, ObjectId):
                    out[k] = str(v)
                else:
                    out[k] = sanitize(v)
            return out
        elif isinstance(obj, list):
            return [sanitize(x) for x in obj]
        elif isinstance(obj, datetime):
            return obj.isoformat()
        else:
            return obj

    return {"documents": sanitize(docs)}


@app.get("/patients/{registration_id}/documents/{file_id}/download")
async def download_patient_document(registration_id: str, file_id: str, inline: bool | None = None):
    """Download or preview a previously uploaded patient document.
    - `inline=1` will attempt to return the file with a media-type so browsers can preview images/videos
    - otherwise the file is returned as an attachment for download
    """
    patient = patient_collection.find_one({"registrationId": registration_id}, {"documents": 1})
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    docs = patient.get("documents") or []
    # find by id or stored_name starting with id
    match = None
    for d in docs:
        if str(d.get("id")) == str(file_id) or (d.get("stored_name") and d.get("stored_name").startswith(str(file_id))):
            match = d
            break

    if not match:
        raise HTTPException(status_code=404, detail="Document not found")

    stored_name = match.get("stored_name")
    upload_root = os.path.join(os.getcwd(), 'backend', 'uploads', registration_id)
    path = match.get("path") or os.path.join(upload_root, stored_name or "")

    if not path or not os.path.exists(path):
        raise HTTPException(status_code=404, detail="File not found on disk")

    # Set media type for common types to allow browser previews
    ext = os.path.splitext(path)[1].lower().lstrip('.')
    media_type = "application/octet-stream"
    if ext in ('png', 'jpg', 'jpeg', 'gif'):
        media_type = f"image/{'jpeg' if ext in ('jpg','jpeg') else ext}"
    elif ext in ('mp4', 'webm', 'ogg'):
        media_type = f"video/{ext}"
    elif ext == 'pdf':
        media_type = 'application/pdf'

    # If inline flag is set (truthy), return with media_type so browser can preview
    if inline:
        return FileResponse(path, media_type=media_type, filename=match.get('name'))

    # Default: force download
    return FileResponse(path, media_type='application/octet-stream', filename=match.get('name'))


@app.get("/patients/recent")
async def get_most_recent_patient():
    """Return the most recently created patient record."""
    doc = patient_collection.find_one(sort=[('created_at', -1)])
    if not doc:
        raise HTTPException(status_code=404, detail="No patients found")

    def sanitize(obj):
        if isinstance(obj, dict):
            out = {}
            for k, v in obj.items():
                if k == '_id' and isinstance(v, ObjectId):
                    out['id'] = str(v)
                elif isinstance(v, ObjectId):
                    out[k] = str(v)
                elif isinstance(v, datetime):
                    out[k] = v.isoformat()
                else:
                    out[k] = sanitize(v)
            return out
        elif isinstance(obj, list):
            return [sanitize(x) for x in obj]
        else:
            return obj

    return sanitize(doc)

# Search patients by name or email (case-insensitive). Returns a list of lightweight
# documents suitable for showing search results in the UI.
@app.get("/patients/search")
async def search_patients(q: str | None = None, limit: int = 20):
    """Search patients by name or contact email. If q is None or empty returns an empty list.
    Uses case-insensitive anchored regex to match exact or prefix queries.
    """
    if not q or not q.strip():
        return {"results": []}

    # Build a case-insensitive regex that matches anywhere in the name or exact email
    term = q.strip()
    # Escape user input for regex safety
    try:
        import re as _re
        escaped = _re.escape(term)
    except Exception:
        escaped = term

    # Search name (contains) OR contactInfo.email (case-insensitive exact/prefix)
    regex_name = {"$regex": escaped, "$options": "i"}
    regex_email = {"$regex": f"^{escaped}$", "$options": "i"}

    cursor = patient_collection.find(
        {"$or": [{"name": regex_name}, {"contactInfo.email": regex_email}]},
        {"name": 1, "registrationId": 1, "contactInfo.email": 1, "created_at": 1}
    ).limit(limit)

    results = []
    for doc in cursor:
        # extract phone and profilePic if present
        contact = doc.get("contactInfo") or {}
        phone = contact.get("phone")
        # Fallback: some records store phone under emergencyContact or other keys
        if not phone:
            ec = doc.get("emergencyContact") or {}
            phone = ec.get("phone") or ec.get("contact") or None
        profile_pic = doc.get("profilePic") or doc.get("profile_pic")

        # derive a last visit date from encounters if available
        last_visit = None
        encs = doc.get("encounters") or []
        if isinstance(encs, list) and len(encs) > 0:
            try:
                # Prefer the last encounter's date if present
                lv = encs[-1].get("date")
                if hasattr(lv, 'isoformat'):
                    last_visit = lv.isoformat()
                else:
                    last_visit = str(lv)
            except Exception:
                last_visit = None
        # If no last visit found, fall back to created_at if available
        if not last_visit:
            last_visit = doc.get("created_at")
        results.append({
            "name": doc.get("name"),
            "registrationId": doc.get("registrationId"),
            "email": contact.get("email"),
            "phone": phone,
            "profilePic": profile_pic,
            "created_at": doc.get("created_at"),
            "lastVisit": last_visit,
        })

    return {"results": results}


@app.get("/patients/all")
async def get_all_patients():
    """Retrieve all patients with their basic information."""
    try:
        cursor = patient_collection.find(
            {},
            {"name": 1, "registrationId": 1, "demographics": 1, "contactInfo": 1, "created_at": 1}
        ).sort("created_at", -1)
        
        patients = []
        for doc in cursor:
            # Convert ObjectId to string for JSON serialization
            doc_copy = {
                "_id": str(doc.get("_id")),
                "name": doc.get("name"),
                "registrationId": doc.get("registrationId"),
                "created_at": doc.get("created_at"),
                "demographics": doc.get("demographics", {}),
                "contactInfo": doc.get("contactInfo", {}),
            }
            patients.append(doc_copy)
        
        return {"patients": patients}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error retrieving patients: {str(e)}")


@app.put("/patients/{registration_id}/investigations")
async def upsert_patient_investigations(registration_id: str, investigations: InvestigationsModel = Body(...), updated_by: str | None = None):
    """Insert or update investigation sections (optometry, ophthalmicInvestigations,
    iop, systemic) for the patient identified by registration_id.
    The frontend can send one or more of these sections; the endpoint will set
    the provided fields under patient.investigations and push an encounter entry.
    """
    patient = patient_collection.find_one({"registrationId": registration_id})
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    set_updates = {}
    if investigations.optometry is not None:
        set_updates["investigations.optometry"] = investigations.optometry
    if investigations.ophthalmicInvestigations is not None:
        set_updates["investigations.ophthalmicInvestigations"] = investigations.ophthalmicInvestigations
    if investigations.iop is not None:
        set_updates["investigations.iop"] = investigations.iop
    if investigations.systemic is not None:
        set_updates["investigations.systemic"] = investigations.systemic

    if not set_updates:
        raise HTTPException(status_code=400, detail="No investigation data provided")

    # Prepare an encounter log for audit/history
    encounter_entry = {
        "date": datetime.utcnow(),
        "doctor": updated_by or "OPD",
        "type": "investigation_update",
        "details": {
            "fieldsUpdated": list(set_updates.keys())
        }
    }

    update_ops = {"$set": set_updates, "$push": {"encounters": encounter_entry}}
    patient_collection.update_one({"registrationId": registration_id}, update_ops)

    # Return the updated fields
    updated = patient_collection.find_one({"registrationId": registration_id}, {"investigations": 1, "registrationId":1})

    # sanitize before returning
    def sanitize(obj):
        if isinstance(obj, dict):
            out = {}
            for k, v in obj.items():
                if isinstance(v, ObjectId):
                    out[k] = str(v)
                elif isinstance(v, datetime):
                    out[k] = v.isoformat()
                else:
                    out[k] = sanitize(v)
            return out
        elif isinstance(obj, list):
            return [sanitize(x) for x in obj]
        else:
            return obj

    return sanitize(updated)


@app.put("/patients/{registration_id}/doctor")
async def upsert_patient_doctor(registration_id: str, doctor_payload: DoctorEncounterModel = Body(...), updated_by: str | None = None):
    """Store doctor-entered examination/prescription data under patient.doctor and push an encounter.
    The payload is intentionally permissive (dicts) to match the investigations approach used for OPD.
    """
    patient = patient_collection.find_one({"registrationId": registration_id})
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    # Build a list of provided top-level doctor keys so we can both persist the
    # full doctor payload and record which subfields were updated for the encounter.
    provided_keys = []
    for key in ("examination", "prescription", "specialExamination", "investigationsSurgeries"):
        if getattr(doctor_payload, key, None) is not None:
            provided_keys.append(key)

    if not provided_keys:
        raise HTTPException(status_code=400, detail="No doctor data provided")

    # Persist the entire doctor payload under patient.doctor so the frontend's
    # permissive dictionary structure is kept intact. Use model_dump() to get
    # a plain dict that can be stored directly in MongoDB.
    set_updates = {"doctor": doctor_payload.model_dump()}

    encounter_entry = {
        "date": datetime.utcnow(),
        "doctor": updated_by or "Doctor",
        "type": "doctor_update",
        "details": {"fieldsUpdated": [f"doctor.{k}" for k in provided_keys]}
    }

    update_ops = {"$set": set_updates, "$push": {"encounters": encounter_entry}}
    patient_collection.update_one({"registrationId": registration_id}, update_ops)

    updated = patient_collection.find_one({"registrationId": registration_id}, {"doctor": 1, "registrationId":1})

    def sanitize(obj):
        if isinstance(obj, dict):
            out = {}
            for k, v in obj.items():
                if isinstance(v, ObjectId):
                    out[k] = str(v)
                elif isinstance(v, datetime):
                    out[k] = v.isoformat()
                else:
                    out[k] = sanitize(v)
            return out
        elif isinstance(obj, list):
            return [sanitize(x) for x in obj]
        else:
            return obj

    return sanitize(updated)


@app.get("/patients/{registration_id}")
async def get_patient_by_registration(registration_id: str):
    """Return the full patient document for a given registration id (sanitized for JSON)."""
    doc = patient_collection.find_one({"registrationId": registration_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Patient not found")

    def sanitize(obj):
        if isinstance(obj, dict):
            out = {}
            for k, v in obj.items():
                if k == '_id' and isinstance(v, ObjectId):
                    out['id'] = str(v)
                elif isinstance(v, ObjectId):
                    out[k] = str(v)
                elif isinstance(v, datetime):
                    out[k] = v.isoformat()
                else:
                    out[k] = sanitize(v)
            return out
        elif isinstance(obj, list):
            return [sanitize(x) for x in obj]
        else:
            return obj

    return sanitize(doc)


# --- Visit History Endpoints ---

@app.post("/patients/{registration_id}/visit")
async def save_visit_history(registration_id: str, visit_data: dict = Body(...)):
    """
    Save a complete visit record for a patient to MongoDB.
    A visit includes all stages (reception, OPD, doctor) completed.
    If patient doesn't exist, create a minimal record first.
    """
    try:
        print(f"DEBUG: Saving visit for patient {registration_id}")
        print(f"DEBUG: Visit data: {visit_data}")
        
        # Find the patient
        patient = patient_collection.find_one({"registrationId": registration_id})
        
        # If patient doesn't exist, create a minimal record
        if not patient:
            print(f"ℹ Patient {registration_id} not found in MongoDB, creating minimal record...")
            minimal_patient = {
                "registrationId": registration_id,
                "name": visit_data.get("stages", {}).get("reception", {}).get("data", {}).get("patientDetails", {}).get("name", f"Patient {registration_id}"),
                "contactInfo": {
                    "phone": visit_data.get("stages", {}).get("reception", {}).get("data", {}).get("patientDetails", {}).get("phone", ""),
                    "email": visit_data.get("stages", {}).get("reception", {}).get("data", {}).get("patientDetails", {}).get("email", "")
                },
                "visits": [],
                "createdAt": datetime.now().isoformat()
            }
            result = patient_collection.insert_one(minimal_patient)
            print(f"✓ Created minimal patient record for {registration_id} (ID: {result.inserted_id})")
        
        # Create visit record
        visit_record = {
            "visitId": visit_data.get("visitId", f"{registration_id}-{datetime.now().isoformat()}"),
            "visitDate": visit_data.get("visitDate", datetime.now().isoformat()),
            "stages": visit_data.get("stages", {}),
            "createdAt": datetime.now().isoformat()
        }
        
        print(f"DEBUG: Pushing visit record: {visit_record['visitId']}")
        
        # Add visit to patient's visits array in MongoDB (use $setOnInsert to ensure visits array exists)
        result = patient_collection.update_one(
            {"registrationId": registration_id},
            {
                "$push": {"visits": visit_record},
                "$setOnInsert": {"visits": []}  # Ensure visits array exists if creating
            },
            upsert=True  # Create if doesn't exist
        )
        
        print(f"DEBUG: Update result - matched: {result.matched_count}, modified: {result.modified_count}, upserted: {result.upserted_id}")
        
        if result.modified_count > 0 or result.upserted_id:
            print(f"✓ Visit saved to MongoDB for {registration_id}")
            return {
                "status": "success",
                "message": f"Visit saved for patient {registration_id}",
                "visitId": visit_record["visitId"]
            }
        else:
            print(f"✗ No update occurred for {registration_id}")
            raise HTTPException(status_code=400, detail="Failed to save visit")
    
    except Exception as e:
        import traceback
        print(f"✗ Error saving visit: {str(e)}")
        print(f"✗ Traceback: {traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"Failed to save visit: {str(e)}")


@app.get("/patients/{registration_id}/visits")
async def get_patient_visits(registration_id: str):
    """
    Get all visit records for a patient from MongoDB.
    Returns complete examination history with all stages.
    """
    try:
        patient = patient_collection.find_one(
            {"registrationId": registration_id},
            {"visits": 1, "name": 1, "registrationId": 1, "contactInfo": 1}
        )
        
        if not patient:
            raise HTTPException(status_code=404, detail="Patient not found")
        
        visits = patient.get("visits", [])
        
        return {
            "patientName": patient.get("name"),
            "registrationId": registration_id,
            "totalVisits": len(visits),
            "visits": visits,
            "contactInfo": patient.get("contactInfo", {})
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# --- Appointment Management Endpoints ---

@app.post("/appointments")
async def create_appointment(appointment_data: dict = Body(...)):
    """
    Create or book a new appointment.
    Save to MongoDB appointments collection.
    """
    try:
        # Extract appointment details
        appointment = {
            "appointmentId": appointment_data.get("_id", f"APT-{datetime.now().isoformat()}"),
            "patientName": appointment_data.get("patientName"),
            "patientRegistrationId": appointment_data.get("patientRegistrationId"),
            "doctorName": appointment_data.get("doctorName"),
            "doctorId": appointment_data.get("doctorId"),
            "appointmentDate": appointment_data.get("appointmentDate"),
            "appointmentTime": appointment_data.get("appointmentTime"),
            "status": appointment_data.get("status", "booked"),
            "phone": appointment_data.get("phone"),
            "email": appointment_data.get("email"),
            "bookedAt": appointment_data.get("bookedAt", datetime.now().isoformat()),
            "notes": appointment_data.get("notes", ""),
            "createdAt": datetime.now().isoformat()
        }
        
        # Ensure appointments collection exists
        if "appointments" not in db.list_collection_names():
            db.create_collection("appointments")
        
        appointments_collection = db["appointments"]
        result = appointments_collection.insert_one(appointment)
        
        print(f"✓ Appointment created: {appointment['patientName']} (ID: {result.inserted_id})")
        
        return {
            "status": "success",
            "message": f"Appointment created for {appointment['patientName']}",
            "appointmentId": str(result.inserted_id)
        }
    except Exception as e:
        print(f"✗ Error creating appointment: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to create appointment: {str(e)}")


@app.get("/appointments")
async def get_all_appointments():
    """
    Get all appointments from MongoDB.
    """
    try:
        # Ensure collection exists
        if "appointments" not in db.list_collection_names():
            return {
                "status": "success",
                "totalAppointments": 0,
                "appointments": []
            }
        
        appointments_collection = db["appointments"]
        appointments = list(appointments_collection.find())
        
        print(f"✓ Fetched {len(appointments)} appointments")
        
        return {
            "status": "success",
            "totalAppointments": len(appointments),
            "appointments": [sanitize(apt) for apt in appointments]
        }
    except Exception as e:
        print(f"✗ Error fetching appointments: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to fetch appointments: {str(e)}")


@app.get("/appointments/{appointment_id}")
async def get_appointment(appointment_id: str):
    """
    Get a specific appointment by ID.
    """
    try:
        appointments_collection = db["appointments"]
        
        # Try ObjectId first, then string match
        try:
            apt = appointments_collection.find_one({"_id": ObjectId(appointment_id)})
        except:
            apt = appointments_collection.find_one({"appointmentId": appointment_id})
        
        if not apt:
            raise HTTPException(status_code=404, detail="Appointment not found")
        
        return sanitize(apt)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.put("/appointments/{appointment_id}")
async def update_appointment(appointment_id: str, update_data: dict = Body(...)):
    """
    Update appointment status or details.
    Used to move appointments through queue states.
    Will create the appointment if it doesn't exist (upsert).
    """
    try:
        appointments_collection = db["appointments"]
        
        # Build update with timestamp
        update_doc = {
            **update_data,
            "updatedAt": datetime.now().isoformat()
        }
        
        # Try ObjectId first, then string match with upsert
        try:
            result = appointments_collection.update_one(
                {"_id": ObjectId(appointment_id)},
                {"$set": update_doc},
                upsert=True
            )
        except:
            result = appointments_collection.update_one(
                {"appointmentId": appointment_id},
                {"$set": update_doc},
                upsert=True
            )
        
        return {
            "status": "success",
            "message": f"Appointment updated",
            "appointmentId": appointment_id,
            "upserted": result.upserted_id is not None
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/queue/appointments")
async def get_queue_appointments(status: str = None):
    """
    Get appointments filtered by status.
    Used to load specific queue views (booked, reception_pending, etc.)
    """
    try:
        # Ensure collection exists
        if "appointments" not in db.list_collection_names():
            return {
                "status": "success",
                "queue": status or "all",
                "totalAppointments": 0,
                "appointments": []
            }
        
        appointments_collection = db["appointments"]
        
        query = {}
        if status:
            query["status"] = status
        
        appointments = list(appointments_collection.find(query))
        
        print(f"✓ Fetched {len(appointments)} appointments with status: {status or 'any'}")
        
        return {
            "status": "success",
            "queue": status or "all",
            "totalAppointments": len(appointments),
            "appointments": [sanitize(apt) for apt in appointments]
        }
    except Exception as e:
        print(f"✗ Error fetching queue appointments: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to fetch queue: {str(e)}")


@app.post("/queue/reception")
async def create_reception_queue(item: dict = Body(...)):
    """Create a reception queue item and mark the appointment as reception_pending.
    Prevents duplicate queue entries for the same appointment that is still waiting.
    """
    try:
        rc = db["reception_queue"]
        appt_id = item.get("appointmentId")
        
        # Check if this appointment already has a waiting reception queue entry
        existing = rc.find_one({
            "appointmentId": appt_id,
            "status": {"$in": ["waiting", "in_progress"]}
        })
        if existing:
            return {
                "status": "duplicate",
                "message": "Appointment already in reception queue",
                "queueId": str(existing.get("_id")),
                "item": sanitize(existing)
            }

        doc = {
            "appointmentId": appt_id,
            "registrationId": item.get("registrationId"),
            "patientName": item.get("patientName"),
            "appointmentDate": item.get("appointmentDate"),
            "status": item.get("status", "waiting"),
            "action": item.get("action", "reception_waiting"),
            "receptionData": item.get("receptionData", {}),
            "createdAt": datetime.utcnow().isoformat(),
            "updatedAt": datetime.utcnow().isoformat()
        }

        res = rc.insert_one(doc)

        # Sync appointment status
        appointments_collection = db["appointments"]
        try:
            appointments_collection.update_one({"_id": ObjectId(doc["appointmentId"])}, {"$set": {"status": "reception_pending", "updatedAt": datetime.utcnow().isoformat()}}, upsert=False)
        except Exception:
            # fallback to appointmentId string match
            appointments_collection.update_one({"appointmentId": doc["appointmentId"]}, {"$set": {"status": "reception_pending", "updatedAt": datetime.utcnow().isoformat()}}, upsert=False)

        created = rc.find_one({"_id": res.inserted_id})
        return {"status": "success", "queueId": str(res.inserted_id), "item": sanitize(created)}
    except Exception as e:
        print(f"✗ Error creating reception queue item: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/queue/reception")
async def list_reception_queue(status: str | None = None):
    """List reception queue items, optional filter by status."""
    try:
        rc = db["reception_queue"]
        query = {}
        if status:
            query["status"] = status
        items = list(rc.find(query))
        return {"status": "success", "total": len(items), "items": [sanitize(i) for i in items]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.put("/queue/reception/{queue_id}")
async def update_reception_queue(queue_id: str, payload: dict = Body(...)):
    """Update a reception queue item. If marked done, create an OPD queue item and update patient/appointment."""
    try:
        rc = db["reception_queue"]
        # try ObjectId then string id
        try:
            qobj = rc.find_one({"_id": ObjectId(queue_id)})
        except Exception:
            qobj = rc.find_one({"_id": queue_id})

        if not qobj:
            raise HTTPException(status_code=404, detail="Reception queue item not found")

        updates = {**payload, "updatedAt": datetime.utcnow().isoformat()}
        rc.update_one({"_id": qobj.get("_id")}, {"$set": updates})

        # If reception completed, sync appointment, upsert patient partial data, and push to OPD queue
        if payload.get("status") in ("done", "opd_pending") or payload.get("action") == "reception_done":
            # update appointment status
            appointments_collection = db["appointments"]
            appt_id = qobj.get("appointmentId")
            try:
                appointments_collection.update_one({"_id": ObjectId(appt_id)}, {"$set": {"status": "opd_pending", "updatedAt": datetime.utcnow().isoformat()}}, upsert=False)
            except Exception:
                appointments_collection.update_one({"appointmentId": appt_id}, {"$set": {"status": "opd_pending", "updatedAt": datetime.utcnow().isoformat()}}, upsert=False)

            # upsert patient with reception data
            reg = qobj.get("registrationId")
            reception_data = payload.get("receptionData") or qobj.get("receptionData") or {}
            if reg:
                pat_col = db["patients"]
                encounter = {"date": datetime.utcnow(), "doctor": "Reception", "type": "reception", "details": reception_data}
                pat_col.update_one({"registrationId": reg}, {"$set": {"lastReception": reception_data, "lastUpdated": datetime.utcnow().isoformat()}, "$push": {"encounters": encounter}}, upsert=True)

            # create OPD queue item
            oq = db["opd_queue"]
            opd_doc = {
                "appointmentId": appt_id,
                "registrationId": reg,
                "patientName": qobj.get("patientName"),
                "status": "waiting",
                "opdData": {},
                "receptionData": reception_data,
                "createdAt": datetime.utcnow().isoformat(),
                "updatedAt": datetime.utcnow().isoformat()
            }
            res = oq.insert_one(opd_doc)
            created_opd = oq.find_one({"_id": res.inserted_id})

            return {"status": "success", "message": "Reception completed, OPD queued", "opdQueueId": str(res.inserted_id), "opdItem": sanitize(created_opd)}

        updated = rc.find_one({"_id": qobj.get("_id")})
        return {"status": "success", "item": sanitize(updated)}
    except HTTPException:
        raise
    except Exception as e:
        print(f"✗ Error updating reception queue item: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/queue/opd")
async def create_opd_queue(item: dict = Body(...)):
    """Create an OPD queue item and optionally update appointment status.
    Prevents duplicate queue entries for the same appointment that is still waiting.
    """
    try:
        oq = db["opd_queue"]
        appt_id = item.get("appointmentId")
        
        # Check if this appointment already has a waiting OPD queue entry
        existing = oq.find_one({
            "appointmentId": appt_id,
            "status": {"$in": ["waiting", "in_progress"]}
        })
        if existing:
            return {
                "status": "duplicate",
                "message": "Appointment already in OPD queue",
                "queueId": str(existing.get("_id")),
                "item": sanitize(existing)
            }
        
        doc = {
            "appointmentId": appt_id,
            "registrationId": item.get("registrationId"),
            "patientName": item.get("patientName"),
            "status": item.get("status", "waiting"),
            "opdData": item.get("opdData", {}),
            "receptionData": item.get("receptionData", {}),
            "createdAt": datetime.utcnow().isoformat(),
            "updatedAt": datetime.utcnow().isoformat()
        }
        res = oq.insert_one(doc)

        # sync appointment
        appointments_collection = db["appointments"]
        try:
            appointments_collection.update_one({"_id": ObjectId(doc["appointmentId"])}, {"$set": {"status": "opd_pending", "updatedAt": datetime.utcnow().isoformat()}}, upsert=False)
        except Exception:
            appointments_collection.update_one({"appointmentId": doc["appointmentId"]}, {"$set": {"status": "opd_pending", "updatedAt": datetime.utcnow().isoformat()}}, upsert=False)

        created = oq.find_one({"_id": res.inserted_id})
        return {"status": "success", "queueId": str(res.inserted_id), "item": sanitize(created)}
    except Exception as e:
        print(f"✗ Error creating OPD queue item: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/queue/opd")
async def list_opd_queue(status: str | None = None):
    try:
        oq = db["opd_queue"]
        query = {}
        if status:
            query["status"] = status
        items = list(oq.find(query))
        return {"status": "success", "total": len(items), "items": [sanitize(i) for i in items]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.put("/queue/opd/{queue_id}")
async def update_opd_queue(queue_id: str, payload: dict = Body(...)):
    try:
        oq = db["opd_queue"]
        try:
            qobj = oq.find_one({"_id": ObjectId(queue_id)})
        except Exception:
            qobj = oq.find_one({"_id": queue_id})

        if not qobj:
            raise HTTPException(status_code=404, detail="OPD queue item not found")

        updates = {**payload, "updatedAt": datetime.utcnow().isoformat()}
        oq.update_one({"_id": qobj.get("_id")}, {"$set": updates})

        # If OPD completed, update appointment, patient, and create doctor queue item
        if payload.get("status") in ("done", "doctor_pending") or payload.get("action") == "opd_done":
            appointments_collection = db["appointments"]
            appt_id = qobj.get("appointmentId")
            try:
                appointments_collection.update_one({"_id": ObjectId(appt_id)}, {"$set": {"status": "doctor_pending", "updatedAt": datetime.utcnow().isoformat()}}, upsert=False)
            except Exception:
                appointments_collection.update_one({"appointmentId": appt_id}, {"$set": {"status": "doctor_pending", "updatedAt": datetime.utcnow().isoformat()}}, upsert=False)

            # update patient with opd data
            reg = qobj.get("registrationId")
            opd_data = payload.get("opdData") or qobj.get("opdData") or {}
            reception_data = qobj.get("receptionData") or {}
            
            if reg:
                pat_col = db["patients"]
                encounter = {"date": datetime.utcnow(), "doctor": "OPD", "type": "opd", "details": opd_data}
                # Merge OPD data into patient record
                update_fields = {
                    "lastOpd": opd_data,
                    "lastUpdated": datetime.utcnow().isoformat()
                }
                # Add any specific OPD fields (optometry, iop, etc.) if present
                for key in ["optometry", "iop", "ophthalmicInvestigations", "systemicInvestigations", "specialExaminations"]:
                    if key in opd_data:
                        update_fields[key] = opd_data[key]
                
                pat_col.update_one({"registrationId": reg}, {"$set": update_fields, "$push": {"encounters": encounter}}, upsert=True)

            # Create doctor queue item
            dq = db["doctor_queue"]
            doctor_doc = {
                "appointmentId": appt_id,
                "registrationId": reg,
                "patientName": qobj.get("patientName"),
                "status": "waiting",
                "doctorData": {},
                "opdData": opd_data,
                "receptionData": reception_data,
                "createdAt": datetime.utcnow().isoformat(),
                "updatedAt": datetime.utcnow().isoformat()
            }
            res = dq.insert_one(doctor_doc)
            created_doctor = dq.find_one({"_id": res.inserted_id})

            return {"status": "success", "message": "OPD completed, Doctor queued", "doctorQueueId": str(res.inserted_id), "doctorItem": sanitize(created_doctor)}

        updated = oq.find_one({"_id": qobj.get("_id")})
        return {"status": "success", "item": sanitize(updated)}
    except HTTPException:
        raise
    except Exception as e:
        print(f"✗ Error updating OPD queue item: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


# ==================== DOCTOR QUEUE ENDPOINTS ====================

@app.post("/queue/doctor")
async def create_doctor_queue(item: dict = Body(...)):
    """Create a doctor queue item.
    Prevents duplicate queue entries for the same appointment that is still waiting.
    """
    try:
        dq = db["doctor_queue"]
        appt_id = item.get("appointmentId")
        
        # Check if this appointment already has a waiting doctor queue entry
        existing = dq.find_one({
            "appointmentId": appt_id,
            "status": {"$in": ["waiting", "in_progress"]}
        })
        if existing:
            return {
                "status": "duplicate",
                "message": "Appointment already in doctor queue",
                "queueId": str(existing.get("_id")),
                "item": sanitize(existing)
            }
        
        doc = {
            "appointmentId": appt_id,
            "registrationId": item.get("registrationId"),
            "patientName": item.get("patientName"),
            "status": item.get("status", "waiting"),
            "doctorData": item.get("doctorData", {}),
            "opdData": item.get("opdData", {}),
            "receptionData": item.get("receptionData", {}),
            "createdAt": datetime.utcnow().isoformat(),
            "updatedAt": datetime.utcnow().isoformat()
        }
        res = dq.insert_one(doc)

        # sync appointment
        appointments_collection = db["appointments"]
        try:
            appointments_collection.update_one({"_id": ObjectId(doc["appointmentId"])}, {"$set": {"status": "doctor_pending", "updatedAt": datetime.utcnow().isoformat()}}, upsert=False)
        except Exception:
            appointments_collection.update_one({"appointmentId": doc["appointmentId"]}, {"$set": {"status": "doctor_pending", "updatedAt": datetime.utcnow().isoformat()}}, upsert=False)

        created = dq.find_one({"_id": res.inserted_id})
        return {"status": "success", "queueId": str(res.inserted_id), "item": sanitize(created)}
    except Exception as e:
        print(f"✗ Error creating doctor queue item: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/queue/doctor")
async def list_doctor_queue(status: str | None = None):
    """List doctor queue items."""
    try:
        dq = db["doctor_queue"]
        query = {}
        if status:
            query["status"] = status
        items = list(dq.find(query))
        return {"status": "success", "total": len(items), "items": [sanitize(i) for i in items]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.put("/queue/doctor/{queue_id}")
async def update_doctor_queue(queue_id: str, payload: dict = Body(...)):
    """Update a doctor queue item. If marked done, CREATE A NEW VISIT RECORD and mark discharged.
    This preserves patient history - each visit is a separate record, not an overwrite.
    """
    try:
        dq = db["doctor_queue"]
        try:
            qobj = dq.find_one({"_id": ObjectId(queue_id)})
        except Exception:
            qobj = dq.find_one({"_id": queue_id})

        if not qobj:
            raise HTTPException(status_code=404, detail="Doctor queue item not found")

        updates = {**payload, "updatedAt": datetime.utcnow().isoformat()}
        dq.update_one({"_id": qobj.get("_id")}, {"$set": updates})

        # If doctor completed, update appointment to discharged and CREATE A NEW VISIT RECORD
        if payload.get("status") in ("done", "discharged") or payload.get("action") == "doctor_done":
            appointments_collection = db["appointments"]
            appt_id = qobj.get("appointmentId")
            try:
                appointments_collection.update_one({"_id": ObjectId(appt_id)}, {"$set": {"status": "discharged", "updatedAt": datetime.utcnow().isoformat()}}, upsert=False)
            except Exception:
                appointments_collection.update_one({"appointmentId": appt_id}, {"$set": {"status": "discharged", "updatedAt": datetime.utcnow().isoformat()}}, upsert=False)

            # CREATE A NEW VISIT RECORD (not overwrite)
            reg = qobj.get("registrationId")
            doctor_data = payload.get("doctorData") or qobj.get("doctorData") or {}
            opd_data = qobj.get("opdData") or {}
            reception_data = qobj.get("receptionData") or {}
            
            if reg:
                pat_col = db["patients"]
                now = datetime.utcnow()
                
                # Create a complete visit record with all stages
                visit_record = {
                    "visitId": f"{reg}-{now.strftime('%Y%m%d%H%M%S')}",
                    "visitDate": now.isoformat(),
                    "appointmentId": appt_id,
                    "stages": {
                        "reception": {
                            "stageCompletedAt": reception_data.get("completedAt", now.isoformat()),
                            "data": reception_data
                        },
                        "opd": {
                            "stageCompletedAt": opd_data.get("completedAt", now.isoformat()),
                            "data": opd_data
                        },
                        "doctor": {
                            "stageCompletedAt": now.isoformat(),
                            "data": doctor_data
                        }
                    },
                    "dischargedAt": now.isoformat()
                }
                
                # Push the visit record to the visits array (preserving history)
                # Only update lastVisit timestamp, don't overwrite clinical data
                pat_col.update_one(
                    {"registrationId": reg},
                    {
                        "$push": {"visits": visit_record},
                        "$set": {
                            "lastVisit": now.isoformat(),
                            "lastUpdated": now.isoformat()
                        }
                    },
                    upsert=True
                )
                
                print(f"✓ Visit record saved for patient {reg} - Visit ID: {visit_record['visitId']}")

            return {"status": "success", "message": "Doctor consultation completed, visit record saved, patient discharged"}

        updated = dq.find_one({"_id": qobj.get("_id")})
        return {"status": "success", "item": sanitize(updated)}
    except HTTPException:
        raise
    except Exception as e:
        print(f"✗ Error updating doctor queue item: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.put("/patients/{registration_id}")
async def save_patient_examination(registration_id: str, patient_data: dict = Body(...)):
    """
    Simple endpoint to save complete patient examination record.
    Upserts patient record with all examination data in one call.
    """
    try:
        print(f"\n📝 === SAVE PATIENT EXAMINATION ===")
        print(f"   Registration ID: {registration_id}")
        print(f"   Patient name: {patient_data.get('name', 'Unknown')}")
        print(f"   Data keys: {list(patient_data.keys())}")
        
        patients_collection = db["patients"]
        
        # Add metadata
        patient_data["lastUpdated"] = datetime.utcnow().isoformat()
        patient_data["registrationId"] = registration_id
        
        # Upsert - update if exists, insert if new
        result = patients_collection.update_one(
            {"registrationId": registration_id},
            {"$set": patient_data},
            upsert=True
        )
        
        print(f"✓ MongoDB upsert result:")
        print(f"   - Matched: {result.matched_count}")
        print(f"   - Modified: {result.modified_count}")
        print(f"   - Upserted ID: {result.upserted_id}")
        
        return {
            "status": "success",
            "message": f"Patient {registration_id} examination data saved",
            "registrationId": registration_id,
            "upserted": result.upserted_id is not None,
            "modified": result.modified_count > 0
        }
    except Exception as e:
        print(f"✗ Error saving patient examination: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Failed to save patient: {str(e)}")


# ==================== VISIT EDIT ENDPOINTS ====================

@app.put("/patients/{registration_id}/visits/{visit_id}")
async def update_visit_record(registration_id: str, visit_id: str, visit_data: dict = Body(...)):
    """
    Update a specific visit record for a patient.
    This allows corrections to be made after a visit has been completed.
    Maintains audit trail by adding edit history.
    """
    try:
        print(f"\n📝 === UPDATE VISIT RECORD ===")
        print(f"   Registration ID: {registration_id}")
        print(f"   Visit ID: {visit_id}")
        
        patients_collection = db["patients"]
        patient = patients_collection.find_one({"registrationId": registration_id})
        
        if not patient:
            raise HTTPException(status_code=404, detail="Patient not found")
        
        visits = patient.get("visits", [])
        visit_index = None
        
        # Find the visit by visitId
        for idx, visit in enumerate(visits):
            if visit.get("visitId") == visit_id:
                visit_index = idx
                break
        
        if visit_index is None:
            raise HTTPException(status_code=404, detail="Visit not found")
        
        # Get original visit for audit
        original_visit = visits[visit_index]
        
        # Create edit history entry
        edit_entry = {
            "editedAt": datetime.utcnow().isoformat(),
            "editedBy": visit_data.get("editedBy", "Unknown"),
            "reason": visit_data.get("editReason", "Correction"),
            "previousData": original_visit.get("stages", {})
        }
        
        # Update the visit with new data
        updated_visit = {
            **original_visit,
            "stages": visit_data.get("stages", original_visit.get("stages", {})),
            "lastEditedAt": datetime.utcnow().isoformat(),
            "editHistory": original_visit.get("editHistory", []) + [edit_entry]
        }
        
        # Update the visit in the array
        visits[visit_index] = updated_visit
        
        # Save back to database
        result = patients_collection.update_one(
            {"registrationId": registration_id},
            {"$set": {"visits": visits, "lastUpdated": datetime.utcnow().isoformat()}}
        )
        
        print(f"✓ Visit updated successfully")
        
        return {
            "status": "success",
            "message": f"Visit {visit_id} updated for patient {registration_id}",
            "visitId": visit_id
        }
    except HTTPException:
        raise
    except Exception as e:
        print(f"✗ Error updating visit: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to update visit: {str(e)}")


# ==================== RECALL PATIENT ENDPOINTS ====================

@app.post("/queue/recall/to-reception")
async def recall_to_reception(payload: dict = Body(...)):
    """
    Recall a patient from OPD queue back to reception queue for corrections.
    Removes from OPD queue and re-adds to reception queue.
    """
    try:
        queue_id = payload.get("queueId")
        reason = payload.get("reason", "Correction needed")
        
        oq = db["opd_queue"]
        rc = db["reception_queue"]
        
        # Find the OPD queue item
        try:
            qobj = oq.find_one({"_id": ObjectId(queue_id)})
        except:
            qobj = oq.find_one({"_id": queue_id})
        
        if not qobj:
            raise HTTPException(status_code=404, detail="OPD queue item not found")
        
        # Create new reception queue item with recall flag
        recall_doc = {
            "appointmentId": qobj.get("appointmentId"),
            "registrationId": qobj.get("registrationId"),
            "patientName": qobj.get("patientName"),
            "status": "waiting",
            "action": "recalled_for_correction",
            "receptionData": qobj.get("receptionData", {}),
            "recallReason": reason,
            "recalledFrom": "opd",
            "recalledAt": datetime.utcnow().isoformat(),
            "createdAt": datetime.utcnow().isoformat(),
            "updatedAt": datetime.utcnow().isoformat()
        }
        
        # Insert into reception queue
        res = rc.insert_one(recall_doc)
        
        # Remove from OPD queue (or mark as recalled)
        oq.update_one({"_id": qobj.get("_id")}, {"$set": {"status": "recalled", "recalledAt": datetime.utcnow().isoformat()}})
        
        # Update appointment status
        appointments_collection = db["appointments"]
        appt_id = qobj.get("appointmentId")
        try:
            appointments_collection.update_one({"_id": ObjectId(appt_id)}, {"$set": {"status": "reception_pending", "recalled": True}})
        except:
            appointments_collection.update_one({"appointmentId": appt_id}, {"$set": {"status": "reception_pending", "recalled": True}})
        
        return {
            "status": "success",
            "message": "Patient recalled to reception",
            "newQueueId": str(res.inserted_id)
        }
    except HTTPException:
        raise
    except Exception as e:
        print(f"✗ Error recalling to reception: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/queue/recall/to-opd")
async def recall_to_opd(payload: dict = Body(...)):
    """
    Recall a patient from doctor queue back to OPD queue for corrections.
    Removes from doctor queue and re-adds to OPD queue.
    """
    try:
        queue_id = payload.get("queueId")
        reason = payload.get("reason", "Correction needed")
        
        dq = db["doctor_queue"]
        oq = db["opd_queue"]
        
        # Find the doctor queue item
        try:
            qobj = dq.find_one({"_id": ObjectId(queue_id)})
        except:
            qobj = dq.find_one({"_id": queue_id})
        
        if not qobj:
            raise HTTPException(status_code=404, detail="Doctor queue item not found")
        
        # Create new OPD queue item with recall flag
        recall_doc = {
            "appointmentId": qobj.get("appointmentId"),
            "registrationId": qobj.get("registrationId"),
            "patientName": qobj.get("patientName"),
            "status": "waiting",
            "action": "recalled_for_correction",
            "opdData": qobj.get("opdData", {}),
            "receptionData": qobj.get("receptionData", {}),
            "recallReason": reason,
            "recalledFrom": "doctor",
            "recalledAt": datetime.utcnow().isoformat(),
            "createdAt": datetime.utcnow().isoformat(),
            "updatedAt": datetime.utcnow().isoformat()
        }
        
        # Insert into OPD queue
        res = oq.insert_one(recall_doc)
        
        # Remove from doctor queue (or mark as recalled)
        dq.update_one({"_id": qobj.get("_id")}, {"$set": {"status": "recalled", "recalledAt": datetime.utcnow().isoformat()}})
        
        # Update appointment status
        appointments_collection = db["appointments"]
        appt_id = qobj.get("appointmentId")
        try:
            appointments_collection.update_one({"_id": ObjectId(appt_id)}, {"$set": {"status": "opd_pending", "recalled": True}})
        except:
            appointments_collection.update_one({"appointmentId": appt_id}, {"$set": {"status": "opd_pending", "recalled": True}})
        
        return {
            "status": "success",
            "message": "Patient recalled to OPD",
            "newQueueId": str(res.inserted_id)
        }
    except HTTPException:
        raise
    except Exception as e:
        print(f"✗ Error recalling to OPD: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


# ============ BILLING & INSURANCE ENDPOINTS ============

@app.get("/api/billing/patient/{reg_id}/summary")
def get_billing_summary(reg_id: str):
    """Get billing summary for a patient.
    Returns: {totalOutstanding, totalPaid, pendingClaims, deductibleMet}
    """
    p = patient_collection.find_one({"registrationId": reg_id})
    if not p:
        return {"totalOutstanding": 0, "totalPaid": 0, "pendingClaims": 0, "deductibleMet": 0}
    
    invoices = p.get("billing", {}).get("invoices", [])
    
    total_outstanding = sum(inv["patientResponsibility"] for inv in invoices if inv.get("status") != "paid")
    total_paid = sum(inv["patientResponsibility"] for inv in invoices if inv.get("status") == "paid")
    pending_claims = sum(1 for inv in invoices if inv.get("status") == "pending")
    deductible_met = p.get("billing", {}).get("insurance", {}).get("deductibleMet", 0)
    
    return {
        "totalOutstanding": total_outstanding,
        "totalPaid": total_paid,
        "pendingClaims": pending_claims,
        "deductibleMet": deductible_met
    }


@app.get("/api/billing/patient/{reg_id}/insurance")
def get_patient_insurance(reg_id: str):
    """Get insurance information for a patient."""
    p = patient_collection.find_one({"registrationId": reg_id})
    if not p:
        return None
    
    insurance = p.get("billing", {}).get("insurance", {})
    return {
        "provider": insurance.get("provider", ""),
        "policyNumber": insurance.get("policyNumber", ""),
        "groupNumber": insurance.get("groupNumber", ""),
        "coverageType": insurance.get("coverageType", ""),
        "copay": insurance.get("copay", ""),
        "deductible": insurance.get("deductible", ""),
        "deductibleMet": insurance.get("deductibleMet", 0),
        "outOfPocketMax": insurance.get("outOfPocketMax", ""),
        "outOfPocketMet": insurance.get("outOfPocketMet", 0),
        "effectiveDate": insurance.get("effectiveDate", ""),
        "expirationDate": insurance.get("expirationDate", ""),
        "coverageVerified": insurance.get("coverageVerified", False),
        "lastVerified": insurance.get("lastVerified", "")
    }


@app.put("/api/billing/patient/{reg_id}/insurance")
def update_patient_insurance(reg_id: str, insurance_data: dict = Body(...)):
    """Update insurance information for a patient."""
    try:
        patient_collection.update_one(
            {"registrationId": reg_id},
            {"$set": {
                "billing.insurance": insurance_data,
                "updatedAt": datetime.utcnow().isoformat()
            }},
            upsert=True
        )
        return {"status": "success", "message": "Insurance information updated"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/billing/patient/{reg_id}/invoices")
def get_patient_invoices(reg_id: str):
    """Get all invoices for a patient."""
    p = patient_collection.find_one({"registrationId": reg_id})
    if not p:
        return []
    
    invoices = p.get("billing", {}).get("invoices", [])
    # Sort by date descending
    return sorted(invoices, key=lambda x: x.get("date", ""), reverse=True)


@app.post("/api/billing/patient/{reg_id}/invoices")
def create_invoice(reg_id: str, invoice_data: dict = Body(...)):
    """Create a new invoice for a patient."""
    try:
        invoice = {
            "id": f"INV-{datetime.now().strftime('%Y-%m')}-{str(uuid.uuid4())[:8].upper()}",
            "date": invoice_data.get("date", datetime.now().strftime("%Y-%m-%d")),
            "service": invoice_data.get("service", ""),
            "amount": float(invoice_data.get("amount", 0)),
            "status": invoice_data.get("status", "pending"),
            "insuranceCovered": float(invoice_data.get("insuranceCovered", 0)),
            "patientResponsibility": float(invoice_data.get("patientResponsibility", 0)),
            "notes": invoice_data.get("notes", ""),
            "createdAt": datetime.utcnow().isoformat()
        }
        
        patient_collection.update_one(
            {"registrationId": reg_id},
            {"$push": {"billing.invoices": invoice}},
            upsert=True
        )
        
        return {"status": "success", "invoiceId": invoice["id"]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/billing/patient/{reg_id}/payments")
def get_patient_payments(reg_id: str):
    """Get all payments for a patient."""
    p = patient_collection.find_one({"registrationId": reg_id})
    if not p:
        return []
    
    payments = p.get("billing", {}).get("payments", [])
    # Sort by date descending
    return sorted(payments, key=lambda x: x.get("date", ""), reverse=True)


@app.post("/api/billing/patient/{reg_id}/payments")
def record_payment(reg_id: str, payment_data: dict = Body(...)):
    """Record a payment for a patient."""
    try:
        payment = {
            "id": f"PAY-{str(uuid.uuid4())[:8].upper()}",
            "date": payment_data.get("date", datetime.now().strftime("%Y-%m-%d")),
            "amount": float(payment_data.get("amount", 0)),
            "method": payment_data.get("method", ""),
            "invoiceId": payment_data.get("invoiceId", ""),
            "notes": payment_data.get("notes", ""),
            "createdAt": datetime.utcnow().isoformat()
        }
        
        patient_collection.update_one(
            {"registrationId": reg_id},
            {"$push": {"billing.payments": payment}},
            upsert=True
        )
        
        # Update invoice status if all paid
        if payment_data.get("invoiceId"):
            p = patient_collection.find_one({"registrationId": reg_id})
            invoices = p.get("billing", {}).get("invoices", [])
            payments = p.get("billing", {}).get("payments", [])
            
            # Find invoice and update if fully paid
            for inv in invoices:
                if inv.get("id") == payment_data.get("invoiceId"):
                    inv_total = inv.get("patientResponsibility", 0)
                    paid = sum(pay["amount"] for pay in payments if pay.get("invoiceId") == inv.get("id"))
                    if paid >= inv_total:
                        inv["status"] = "paid"
                    break
            
            patient_collection.update_one(
                {"registrationId": reg_id},
                {"$set": {"billing.invoices": invoices}}
            )
        
        return {"status": "success", "paymentId": payment["id"]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/billing/patient/{reg_id}/claims")
def get_insurance_claims(reg_id: str):
    """Get insurance claims for a patient."""
    p = patient_collection.find_one({"registrationId": reg_id})
    if not p:
        return []
    
    claims = p.get("billing", {}).get("claims", [])
    return sorted(claims, key=lambda x: x.get("dateFiled", ""), reverse=True)


@app.post("/api/billing/patient/{reg_id}/claims")
def create_claim(reg_id: str, claim_data: dict = Body(...)):
    """Create an insurance claim for a patient."""
    try:
        claim = {
            "id": f"CLM-{datetime.now().strftime('%Y-%m')}-{str(uuid.uuid4())[:8].upper()}",
            "dateFiled": claim_data.get("dateFiled", datetime.now().strftime("%Y-%m-%d")),
            "service": claim_data.get("service", ""),
            "billed": float(claim_data.get("billed", 0)),
            "approved": float(claim_data.get("approved", 0)),
            "status": claim_data.get("status", "pending"),
            "invoiceId": claim_data.get("invoiceId", ""),
            "notes": claim_data.get("notes", ""),
            "createdAt": datetime.utcnow().isoformat()
        }
        
        patient_collection.update_one(
            {"registrationId": reg_id},
            {"$push": {"billing.claims": claim}},
            upsert=True
        )
        
        return {"status": "success", "claimId": claim["id"]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))