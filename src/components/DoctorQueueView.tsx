import { useState, useEffect } from 'react';
import { CheckCircle2, Stethoscope, AlertCircle, Save, RotateCcw } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { QueuedPatient } from './queueTypes';
import { PatientData } from './patient';

interface DoctorQueueViewProps {
  userRole?: string;
  onPatientSelected?: (patient: QueuedPatient, patientData: PatientData) => void;
}

export function DoctorQueueView({ userRole, onPatientSelected }: DoctorQueueViewProps) {
  const [queue, setQueue] = useState<QueuedPatient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<QueuedPatient | null>(null);
  const [diagnosis, setDiagnosis] = useState('');
  const [prescription, setPrescription] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDoctorQueue();
    window.addEventListener('doctorQueueUpdated', fetchDoctorQueue);
    return () => window.removeEventListener('doctorQueueUpdated', fetchDoctorQueue);
  }, []);

  const fetchDoctorQueue = () => {
    (async () => {
      try {
        // Fetch from dedicated doctor queue collection - only show waiting patients
        const resp = await fetch('http://localhost:8008/queue/doctor?status=waiting');
        if (!resp.ok) throw new Error('Failed to load doctor queue');
        const json = await resp.json();
        // Filter to only show waiting patients (not done/discharged)
        const waitingItems = (json.items || []).filter((item: any) => 
          item.status === 'waiting' || !item.status
        );
        setQueue(waitingItems);
        setLoading(false);
      } catch (e) {
        console.error('Error loading doctor queue:', e);
        setQueue([]);
        setLoading(false);
      }
    })();
  };

  const handleSelectPatient = (patient: QueuedPatient) => {
    setSelectedPatient(patient);
    setDiagnosis('');
    setPrescription('');
    
    // Extract data from doctor queue item - data is nested in opdData and receptionData
    const od = (patient as any).opdData || {};
    const rd = (patient as any).receptionData || {};
    
    // receptionData has nested structure: receptionData.patientDetails, receptionData.presentingComplaints, etc.
    const rdPatientDetails = rd.patientDetails || {};
    const rdPresentingComplaints = rd.presentingComplaints || {};
    const rdMedicalHistory = rd.medicalHistory || {};
    const rdDrugHistory = rd.drugHistory || {};
    
    const regId = (patient as any).registrationId || patient.patientRegistrationId || rdPatientDetails.registrationId || '';
    const name = patient.patientName || rdPatientDetails.name || '';
    const phone = rdPatientDetails.phone || (patient as any).phone || '';
    const email = rdPatientDetails.email || (patient as any).email || '';
    
    // Convert QueuedPatient to PatientData format for dashboard
    // Use THIS VISIT's data from receptionData and opdData, NOT from patient document
    const patientData: PatientData = {
      patientDetails: {
        name: name,
        registrationId: regId,
        age: rdPatientDetails.age || '',
        sex: rdPatientDetails.sex || '',
        profilePic: null,
        password: '',
        phone: phone,
        email: email,
        address: rdPatientDetails.address || '',
        bloodType: rdPatientDetails.bloodType || '',
        allergies: rdPatientDetails.allergies || '',
        emergencyContact: rdPatientDetails.emergencyContact || ''
      },
      // Use THIS VISIT's clinical data from receptionData
      presentingComplaints: rdPresentingComplaints.complaints ? rdPresentingComplaints : {
        complaints: [],
        history: { severity: '', onset: '', aggravating: '', relieving: '', associated: '' },
        timeline: []
      },
      medicalHistory: rdMedicalHistory.medical ? rdMedicalHistory : {
        medical: [],
        surgical: [],
        familyHistory: '',
        socialHistory: { smoking: '', alcohol: '', exercise: '' }
      },
      drugHistory: rdDrugHistory.allergies ? rdDrugHistory : {
        allergies: [],
        currentMeds: [],
        compliance: { adherenceRate: '', missedDoses: '', lastRefill: '' },
        previousMeds: ''
      },
      // OPD data from THIS VISIT's opdData
      optometry: od.optometry || {},
      iop: od.iop || {},
      ophthalmicInvestigations: od.ophthalmicInvestigations || {},
      systemicInvestigations: od.systemicInvestigations || {}
    };
    
    // Call parent callback to update dashboard
    if (onPatientSelected) {
      onPatientSelected(patient, patientData);
    }
  };

  const sendToDashboard = () => {
    if (!selectedPatient) return;
    handleSelectPatient(selectedPatient);
  };

  const completeConsultation = async () => {
    if (!selectedPatient) return;

    try {
      // Get correct registration ID from queue item
      const rd = (selectedPatient as any).receptionData || {};
      const registrationId = (selectedPatient as any).registrationId || selectedPatient.patientRegistrationId || rd.patientRegistrationId;
      const queueId = (selectedPatient as any).id || selectedPatient._id;
      
      if (!registrationId) {
        alert('Cannot complete: Patient has no registration ID');
        return;
      }

      const doctorData = {
        diagnosis,
        prescription,
        completedAt: new Date().toISOString()
      };

      // Update doctor queue item on backend (this will update appointment and patient)
      try {
        console.log('Updating doctor queue item:', queueId);
        const resp = await fetch(`http://localhost:8008/queue/doctor/${encodeURIComponent(queueId)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            status: 'done',
            action: 'doctor_done',
            doctorData: doctorData
          })
        });
        if (!resp.ok) {
          const errorText = await resp.text();
          throw new Error(`Failed to update doctor queue: ${resp.status} - ${errorText}`);
        }
        console.log('Doctor queue updated, patient discharged');
      } catch (e) {
        console.error('Failed to update doctor queue:', e);
        alert('Failed to persist doctor data to server. Please retry.');
        return;
      }

      // Notify other components to refresh
      window.dispatchEvent(new CustomEvent('doctorQueueUpdated', { detail: { registrationId } }));

      setSelectedPatient(null);
      setDiagnosis('');
      setPrescription('');
      alert('Patient discharged successfully');
    } catch (err) {
      console.error('Error completing consultation:', err);
    }
  };

  // Recall patient back to OPD
  const recallToOpd = async () => {
    if (!selectedPatient) return;
    
    const reason = prompt('Enter reason for recalling patient to OPD:');
    if (!reason) return;

    try {
      const queueId = (selectedPatient as any).id || selectedPatient._id;
      
      const resp = await fetch('http://localhost:8008/queue/recall/to-opd', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          queueId: queueId,
          reason: reason
        })
      });

      if (!resp.ok) {
        throw new Error('Failed to recall patient');
      }

      alert('Patient recalled to OPD for corrections');
      setSelectedPatient(null);
      fetchDoctorQueue();
      
      // Notify OPD queue to refresh
      window.dispatchEvent(new CustomEvent('opdQueueUpdated'));
    } catch (err) {
      console.error('Error recalling patient:', err);
      alert('Failed to recall patient. Please try again.');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-[#0a0a0a]">
        <div className="text-center">
          <Stethoscope className="w-12 h-12 text-[#D4A574] animate-spin mx-auto mb-4" />
          <p className="text-[#8B8B8B]">Loading doctor queue...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white p-8 ml-16">
      {/* Header */}
      <div className="mb-10">
        <h1 className="text-4xl font-light tracking-tight mb-2">Doctor Consultations</h1>
        <p className="text-[#8B8B8B]">Patient consultations and discharge</p>
        <div className="w-16 h-1 bg-gradient-to-r from-[#D4A574] to-transparent rounded-full"></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Queue List */}
        <div className="lg:col-span-2">
          <div className="bg-[#0f0f0f] border border-[#1a1a1a] rounded-xl p-6 mb-6">
            <div className="text-sm text-[#8B8B8B]">
              Consultation Queue: <span className="text-[#D4A574] font-semibold">{queue.length} patients</span>
            </div>
          </div>

          {queue.length === 0 ? (
            <Card className="bg-[#0f0f0f] border border-[#1a1a1a] p-12 text-center">
              <Stethoscope className="w-12 h-12 text-[#5a5a5a] mx-auto mb-4" />
              <p className="text-[#8B8B8B]">No patients in consultation queue</p>
            </Card>
          ) : (
            <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-4">
              {queue.map((patient, idx) => {
                // Extract fields from queue item structure
                const rd = (patient as any).receptionData || {};
                const od = (patient as any).opdData || {};
                const regId = (patient as any).registrationId || patient.patientRegistrationId || rd.patientRegistrationId || '';
                const doctorName = rd.doctorName || (patient as any).doctorName || '';
                const phone = rd.phone || (patient as any).phone || '';
                
                return (
                <button
                  key={(patient as any).id || patient._id || idx}
                  onClick={() => handleSelectPatient(patient)}
                  className={`w-full text-left p-4 rounded-lg border transition-all ${
                    (selectedPatient && ((selectedPatient as any).id === (patient as any).id || selectedPatient._id === patient._id))
                      ? 'bg-[#D4A574]/10 border-[#D4A574]'
                      : 'bg-[#0f0f0f] border-[#1a1a1a] hover:border-[#D4A574]/50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-white font-semibold">{patient.patientName}</span>
                    <span className="text-xs bg-[#D4A574] text-[#0a0a0a] px-2 py-1 rounded font-semibold">
                      #{idx + 1}
                    </span>
                  </div>
                  <div className="text-xs text-[#8B8B8B] space-y-1">
                    <p>ID: <span className="text-[#D4A574] font-mono">{regId}</span></p>
                    {doctorName && <p>Doctor: {doctorName}</p>}
                    {phone && <p>Phone: {phone}</p>}
                    {od.findings && <p className="text-purple-400 italic">OPD: {od.findings}</p>}
                  </div>
                </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Consultation Form */}
        <div className="lg:col-span-1">
          <div className="sticky top-8 bg-[#0f0f0f] border border-[#1a1a1a] rounded-xl p-8 h-fit max-h-[90vh] overflow-y-auto">
            {selectedPatient ? (() => {
              const rd = (selectedPatient as any).receptionData || {};
              const od = (selectedPatient as any).opdData || {};
              const regId = (selectedPatient as any).registrationId || selectedPatient.patientRegistrationId || rd.patientRegistrationId || '';
              const doctorName = rd.doctorName || (selectedPatient as any).doctorName || '';
              const appointmentDate = rd.appointmentDate || (selectedPatient as any).appointmentDate || '';
              const appointmentTime = rd.appointmentTime || (selectedPatient as any).appointmentTime || '';
              
              return (
              <>
                <h2 className="text-lg font-medium text-white mb-6">Consultation</h2>

                <div className="space-y-6">
                  <div>
                    <p className="text-xs text-[#8B8B8B] uppercase mb-2">Patient</p>
                    <p className="text-white font-semibold">{selectedPatient.patientName}</p>
                    <p className="text-xs text-[#D4A574] font-mono mt-1">{regId}</p>
                  </div>

                  {doctorName && (
                    <div>
                      <p className="text-xs text-[#8B8B8B] uppercase mb-2">Assigned Doctor</p>
                      <p className="text-white text-sm">{doctorName}</p>
                    </div>
                  )}

                  {(appointmentDate || appointmentTime) && (
                    <div>
                      <p className="text-xs text-[#8B8B8B] uppercase mb-2">Appointment</p>
                      <p className="text-white text-sm">{appointmentDate} {appointmentTime && `at ${appointmentTime}`}</p>
                    </div>
                  )}

                  {od.findings && (
                    <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg p-4">
                      <p className="text-xs text-[#8B8B8B] uppercase mb-2">OPD Findings</p>
                      <p className="text-white text-sm whitespace-pre-wrap">{od.findings}</p>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs text-[#8B8B8B] uppercase mb-2">Diagnosis</label>
                    <textarea
                      value={diagnosis}
                      onChange={(e) => setDiagnosis(e.target.value)}
                      placeholder="Enter clinical diagnosis..."
                      className="w-full bg-[#0a0a0a] border border-[#1a1a1a] rounded-lg p-3 text-white text-sm placeholder-[#5a5a5a] focus:border-[#D4A574] outline-none transition-colors"
                      rows={4}
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-[#8B8B8B] uppercase mb-2">Prescription</label>
                    <textarea
                      value={prescription}
                      onChange={(e) => setPrescription(e.target.value)}
                      placeholder="Enter prescription and treatment plan..."
                      className="w-full bg-[#0a0a0a] border border-[#1a1a1a] rounded-lg p-3 text-white text-sm placeholder-[#5a5a5a] focus:border-[#D4A574] outline-none transition-colors"
                      rows={4}
                    />
                  </div>

                  <Button
                    onClick={sendToDashboard}
                    className="w-full bg-[#D4A574] hover:bg-[#E8B88B] text-[#0a0a0a] font-semibold py-3 rounded-lg transition-colors flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Open in Dashboard
                  </Button>

                  {/* Recall Button */}
                  <Button
                    onClick={recallToOpd}
                    variant="outline"
                    className="w-full mt-3 border-yellow-500/50 text-yellow-400 hover:bg-yellow-500/10 font-semibold py-3 rounded-lg transition-colors flex items-center justify-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Recall to OPD
                  </Button>
                  <p className="text-xs text-[#8B8B8B] text-center mt-2">
                    Use if OPD data needs correction
                  </p>
                </div>
              </>
              );
            })() : (
              <div className="text-center py-8">
                <AlertCircle className="w-12 h-12 text-[#5a5a5a] mx-auto mb-4" />
                <p className="text-[#8B8B8B] text-sm">Select a patient to begin consultation</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
