from pydantic import BaseModel, Field
from typing import List, Optional, Union, Any
from datetime import datetime
from bson import ObjectId
from pydantic_core import core_schema

# Helper for MongoDB's _id field
class PyObjectId(ObjectId):
    @classmethod
    def __get_pydantic_core_schema__(
        cls, source_type: Any, handler: Any
    ) -> core_schema.CoreSchema:
        # Validator for when the input is already an ObjectId
        def validate_from_object_id(v: ObjectId) -> ObjectId:
            return v

        # Validator for when the input is a string
        def validate_from_str(v: str) -> ObjectId:
            if not ObjectId.is_valid(v):
                raise ValueError('Invalid ObjectId')
            return ObjectId(v)

        return core_schema.json_or_python_schema(
            json_schema=core_schema.no_info_plain_validator_function(validate_from_str),
            python_schema=core_schema.union_schema(
                [core_schema.is_instance_schema(ObjectId), core_schema.no_info_plain_validator_function(validate_from_str)]
            ),
            serialization=core_schema.plain_serializer_function_ser_schema(str),
        )

# --- Sub-models ---

# --- Sub-models for Receptionist Data ---
class Demographics(BaseModel):
    age: int
    sex: str
    bloodType: str

class ContactInfo(BaseModel):
    phone: str = Field(...)
    email: Optional[str] = None
    address: str = Field(...)

class PatientDetailModel(BaseModel):
    name: str
    password: str
    age: str
    sex: str
    phone: str
    email: Optional[str] = None
    address: str
    bloodType: str
    allergies: str
    emergencyContact: str

class PresentingComplaintHistory(BaseModel):
    severity: Optional[str] = ""
    onset: Optional[str] = ""
    aggravating: Optional[str] = ""
    relieving: Optional[str] = ""
    associated: Optional[str] = ""

class EmergencyContact(BaseModel):
    name: str
    phone: str

class MedicalHistoryItem(BaseModel):
    id: str
    condition: str
    diagnosedYear: str = Field(..., validation_alias="year", serialization_alias="year")
    status: str

class SurgicalHistoryItem(BaseModel):
    id: str
    procedure: str
    procedureYear: str = Field(..., validation_alias="year", serialization_alias="year")
    type: str

class History(BaseModel):
    severity: Optional[str] = ""
    onset: Optional[str] = ""
    aggravating: Optional[str] = ""
    relieving: Optional[str] = ""
    associated: Optional[str] = ""
    medical: List[MedicalHistoryItem] = []
    surgical: List[SurgicalHistoryItem] = []
    family: Optional[str] = ""

class InitialComplaint(BaseModel):
    id: str
    complaint: Optional[str] = ""
    duration: Optional[str] = ""

class PresentingComplaints(BaseModel):
    complaints: List[InitialComplaint] = []
    history: PresentingComplaintHistory = Field(default_factory=PresentingComplaintHistory)

class MedicalHistory(BaseModel):
    medical: List[MedicalHistoryItem] = []
    surgical: List[SurgicalHistoryItem] = []
    familyHistory: Optional[str] = ""

# --- Role-Specific Models ---

# Model for creating a NEW patient (from Receptionist)
class NewPatient(BaseModel):
    patientDetails: PatientDetailModel
    presentingComplaints: PresentingComplaints
    medicalHistory: MedicalHistory
    # Accept drugHistory as a flexible shape from the receptionist form.
    # Typing as Optional[dict] keeps the model permissive while allowing
    # the backend to persist medication-related receptionist input.
    drugHistory: Optional[dict] = None

# --- Encounter Models ---

# Base model for all encounters
class BaseEncounter(BaseModel):
    date: datetime = Field(default_factory=datetime.utcnow)
    doctor: str # Can be "Reception", "Nurse X", "Dr. Y"

# Receptionist's initial encounter data
class ReceptionistEncounter(BaseEncounter):
    presentingComplaints: List[InitialComplaint] = []

# --- Full Patient Model in Database ---

class PatientInDB(BaseModel):
    id: PyObjectId = Field(default_factory=PyObjectId, alias="_id")
    registrationId: str
    name: str
    hashed_password: str
    demographics: Demographics
    contactInfo: ContactInfo
    emergencyContact: EmergencyContact
    allergies: List[str] = []
    documents_id: List[str] = []
    documents: List[dict] = []
    # Persisted drug/medication history if present
    drugHistory: Optional[dict] = None
    # Doctor-entered free-form data (store the four doctor cards as a permissive dict)
    # This allows the frontend to send whatever nested structure it uses for the
    # Ophthalmologist / Special / Medication / Investigations cards and have it
    # persisted without strict Pydantic schema errors.
    doctor: Optional[dict] = None
    history: History
    encounters: List[Union[ReceptionistEncounter, dict]] = [] # Using dict for future nurse/doc models

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}


# --- Models for Updating Encounters (to be expanded) ---

# Example for Nurse data
class NurseEncounterModel(BaseModel):
    optometry: dict # Replace with a detailed OptometryData model
    iop: dict       # Replace with a detailed IOPData model

# Example for Doctor data
class DoctorEncounterModel(BaseModel):
    # Keep the model permissive to accept the frontend's dictionary payload
    # for the doctor's save action. The frontend currently sends a payload
    # shaped like:
    # {
    #   examination: {...},
    #   prescription: {...},
    #   specialExamination: {...},
    #   investigationsSurgeries: {...}
    # }
    examination: Optional[dict] = None
    prescription: Optional[dict] = None
    specialExamination: Optional[dict] = None
    investigationsSurgeries: Optional[dict] = None


# --- Investigations Models ---
class InvestigationsModel(BaseModel):
    """Flexible model to accept investigation data from the frontend cards.
    Each field is intentionally typed as dict to allow the frontend to send
    the exact structure used in the UI. These will be stored under the
    `investigations` key in the patient document.
    """
    optometry: Optional[dict] = None
    ophthalmicInvestigations: Optional[dict] = None
    iop: Optional[dict] = None
    systemic: Optional[dict] = None


# --- User / Auth Models ---
from datetime import datetime

# Allowed roles for the application. These map to the front-end roles.
# Normalization in the API uppercases the incoming role string before validation,
# so we list canonical UPPERCASE role names here.
ALLOWED_ROLES = {"RECEPTIONIST", "OPD", "DOCTOR", "PATIENT"}

class NewUser(BaseModel):
    username: str
    full_name: Optional[str] = None
    password: str
    role: str


class UserInDB(BaseModel):
    id: PyObjectId = Field(default_factory=PyObjectId, alias="_id")
    username: str
    full_name: Optional[str] = None
    hashed_password: str
    role: str
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}