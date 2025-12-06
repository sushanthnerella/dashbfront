import { useState, useEffect } from 'react';
import { CheckCircle2, Clock, Send, AlertCircle, User } from 'lucide-react';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { QueuedPatient } from './queueTypes';
import { PatientData } from './patient';

interface ReceptionQueueViewProps {
  userRole?: string;
  onPatientSelected?: (patient: QueuedPatient, patientData: PatientData) => void;
  updatedPatientData?: PatientData;
}

export function ReceptionQueueView({ userRole, onPatientSelected, updatedPatientData }: ReceptionQueueViewProps) {
  const [queue, setQueue] = useState<QueuedPatient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<QueuedPatient | null>(null);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReceptionQueue();
    
    // Listen for storage changes
    const handleStorageChange = () => {
      fetchReceptionQueue();
    };
    
    // Listen for complete check-in event from top button
    const handleCompleteCheckIn = () => {
      if (selectedPatient) {
        completeReception();
      }
    };
    
    // Listen for custom event from AppointmentQueueView
    const handleReceptionQueueUpdated = () => {
      fetchReceptionQueue();
    };
    
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('completeCheckIn', handleCompleteCheckIn);
    window.addEventListener('receptionQueueUpdated', handleReceptionQueueUpdated);
    
    // Also poll every 2 seconds to ensure we catch updates
    const pollInterval = setInterval(() => {
      fetchReceptionQueue();
    }, 2000);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('completeCheckIn', handleCompleteCheckIn);
      window.removeEventListener('receptionQueueUpdated', handleReceptionQueueUpdated);
      clearInterval(pollInterval);
    };
  }, [selectedPatient]);

  const fetchReceptionQueue = async () => {
    try {
      // Fetch reception queue items from backend - only waiting patients
      const response = await fetch('http://localhost:8008/queue/reception?status=waiting');
      if (!response.ok) {
        throw new Error('Failed to load reception queue from server');
      }
      const data = await response.json();
      // Filter to only show waiting patients (not done)
      const waitingItems = (data.items || []).filter((item: any) => 
        item.status === 'waiting' || !item.status
      );
      setQueue(waitingItems);
      setLoading(false);
    } catch (err) {
      console.error('Error loading queue:', err);
      setQueue([]);
      setLoading(false);
    }
  };

  const handleSelectPatient = (patient: QueuedPatient) => {
    setSelectedPatient(patient);
    setNotes((patient as any).receptionNotes || '');
    
    // Extract patient details from receptionData (nested) or top-level fields
    const rd = (patient as any).receptionData || {};
    const regId = (patient as any).registrationId || patient.patientRegistrationId || rd.patientRegistrationId || 'Not Assigned';
    const name = patient.patientName || rd.patientName || '';
    const phone = (patient as any).phone || rd.phone || '';
    const email = (patient as any).email || rd.email || '';
    
    // Create patient data structure from queue patient - PRE-FILLED
    const patientData: PatientData = {
      patientDetails: {
        name: name,
        registrationId: regId,
        age: '',
        sex: '',
        profilePic: null,
        password: '',
        phone: phone,
        email: email,
        address: '',
        bloodType: '',
        allergies: '',
        emergencyContact: ''
      },
      presentingComplaints: {
        complaints: [{ id: '1', complaint: '', duration: '' }],
        history: { severity: '', onset: '', aggravating: '', relieving: '', associated: '' },
        timeline: []
      },
      medicalHistory: {
        medical: [], surgical: [], familyHistory: '',
        socialHistory: { smoking: '', alcohol: '', exercise: '' }
      },
      drugHistory: {
        allergies: [], currentMeds: [],
        compliance: { adherenceRate: '', missedDoses: '', lastRefill: '' },
        previousMeds: ''
      },
      optometry: {
        vision: { unaided: { rightEye: '', leftEye: '' }, withGlass: { rightEye: '', leftEye: '' }, withPinhole: { rightEye: '', leftEye: '' }, bestCorrected: { rightEye: '', leftEye: '' } },
        autoRefraction: { ur: { sph: '', cyl: '', axis: '' }, dr: { sph: '', cyl: '', axis: '' } },
        finalGlasses: { rightEye: { sph: '', cyl: '', axis: '', prism: '', va: '', nv: '' }, leftEye: { sph: '', cyl: '', axis: '', prism: '', va: '', nv: '' }, add: '', mDist: '' },
        oldGlass: { rightEye: { sph: '', cyl: '', axis: '', va: '', add: '' }, leftEye: { sph: '', cyl: '', axis: '', va: '', add: '' } },
        additional: { gpAdvisedFor: '', gpAdvisedBy: '', useOfGlass: '', product: '' }
      }
    };
    
    // Call callback to update parent component
    if (onPatientSelected) {
      onPatientSelected(patient, patientData);
    }
  };

  const completeReception = async () => {
    if (!selectedPatient) return;

    try {
      // Get the correct registration ID (queue items use 'registrationId', not 'patientRegistrationId')
      const rd = (selectedPatient as any).receptionData || {};
      const registrationId = (selectedPatient as any).registrationId || selectedPatient.patientRegistrationId || rd.patientRegistrationId;
      
      if (!registrationId || registrationId === 'Not Assigned') {
        alert('Cannot complete: Patient has no registration ID');
        return;
      }

      // Merge updated patient data from cards with the queued patient
      const updated: QueuedPatient = {
        ...selectedPatient,
        status: 'reception_completed',
        completedByReceptionAt: new Date().toISOString(),
        receptionNotes: notes,
        // Update with any edited data from the cards
        patientName: updatedPatientData?.patientDetails.name || selectedPatient.patientName,
        phone: updatedPatientData?.patientDetails.phone || selectedPatient.phone,
        email: updatedPatientData?.patientDetails.email || selectedPatient.email,
      };

      // Persist patient record to backend - ALWAYS save, even if updatedPatientData is minimal
      const patientPayload = updatedPatientData ? { ...updatedPatientData, name: updated.patientName, registrationId } : {
        name: updated.patientName,
        registrationId,
        phone: updated.phone,
        email: updated.email,
        patientDetails: { name: updated.patientName, registrationId, phone: updated.phone, email: updated.email }
      };
      
      try {
        console.log('Saving patient to backend:', registrationId, patientPayload);
        const resp = await fetch(`http://localhost:8008/patients/${encodeURIComponent(registrationId)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patientPayload)
        });
        if (!resp.ok) {
          const errorText = await resp.text();
          throw new Error(`Failed to save patient data: ${resp.status} - ${errorText}`);
        }
        console.log('Patient saved successfully');
      } catch (e) {
        console.error('Failed to save patient data to backend:', e);
        alert('Failed to persist patient data. Please check server.');
        return;
      }

      // Update reception queue item on backend (this will create the OPD queue item and update patient/appointment)
      try {
        const qid = (selectedPatient as any).id || selectedPatient._id || selectedPatient.appointmentId;
        console.log('Updating reception queue item:', qid);
        const resp = await fetch(`http://localhost:8008/queue/reception/${encodeURIComponent(qid)}`, {
          method: 'PUT', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            status: 'done', 
            action: 'reception_done', 
            receptionData: { ...patientPayload, notes: updated.receptionNotes }, 
            completedAt: updated.completedByReceptionAt 
          })
        });
        if (!resp.ok) {
          const errorText = await resp.text();
          throw new Error(`Reception update failed: ${resp.status} - ${errorText}`);
        }
        console.log('Reception queue updated, OPD queue created');
      } catch (e) {
        console.error('Failed to update reception queue on backend:', e);
        alert('Failed to persist queue state to server.');
        return;
      }

      // Notify components to refresh from backend
      window.dispatchEvent(new CustomEvent('receptionQueueUpdated', { detail: { registrationId: selectedPatient.patientRegistrationId } }));

      setSelectedPatient(null);
      setNotes('');
      alert('Patient check-in completed and moved to OPD queue');
    } catch (err) {
      console.error('Error completing reception:', err);
      alert('Error completing check-in');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-[#0a0a0a]">
        <Clock className="w-12 h-12 text-[#D4A574] animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white p-8 ml-16">
      {/* Header */}
      <div className="mb-10">
        <h1 className="text-4xl font-light tracking-tight mb-2">Reception Queue</h1>
        <p className="text-[#8B8B8B]">Process patients and send to OPD</p>
        <div className="w-16 h-1 bg-gradient-to-r from-[#D4A574] to-transparent rounded-full"></div>
      </div>

      {queue.length === 0 ? (
        <Card className="bg-[#0f0f0f] border border-[#1a1a1a] p-12 text-center rounded-2xl">
          <User className="w-16 h-16 text-[#5a5a5a] mx-auto mb-4" />
          <p className="text-[#8B8B8B] text-lg">No patients waiting at reception</p>
        </Card>
      ) : (
        <>
          {/* Queue Stats */}
          <div className="grid grid-cols-3 gap-4 mb-8">
            <div className="bg-[#0f0f0f] border border-[#1a1a1a] rounded-lg p-4">
              <p className="text-xs text-[#8B8B8B] uppercase mb-2">Total Waiting</p>
              <p className="text-3xl font-light text-[#D4A574]">{queue.length}</p>
            </div>
            <div className="bg-[#0f0f0f] border border-[#1a1a1a] rounded-lg p-4">
              <p className="text-xs text-[#8B8B8B] uppercase mb-2">Currently Processing</p>
              <p className="text-3xl font-light text-[#D4A574]">{selectedPatient ? '1' : '0'}</p>
            </div>
            <div className="bg-[#0f0f0f] border border-[#1a1a1a] rounded-lg p-4">
              <p className="text-xs text-[#8B8B8B] uppercase mb-2">Next in Queue</p>
              <p className="text-3xl font-light text-[#D4A574]">{Math.max(0, queue.length - 1)}</p>
            </div>
          </div>

          {/* Current Patient Card - Prominent Display */}
          {selectedPatient && (() => {
            const rd = (selectedPatient as any).receptionData || {};
            const regId = (selectedPatient as any).registrationId || selectedPatient.patientRegistrationId || rd.patientRegistrationId || '';
            const doctorName = (selectedPatient as any).doctorName || rd.doctorName || '';
            const appointmentTime = (selectedPatient as any).appointmentTime || rd.appointmentTime || '';
            const phone = (selectedPatient as any).phone || rd.phone || '';
            return (
            <div className="mb-8 p-8 bg-gradient-to-br from-[#1a1a1a] to-[#0f0f0f] border-2 border-[#D4A574] rounded-2xl shadow-xl shadow-[#D4A574]/20">
              <div className="flex items-start justify-between mb-6">
                <div>
                  <p className="text-xs text-[#D4A574] uppercase font-semibold mb-1">Currently Serving</p>
                  <h2 className="text-4xl font-light text-white">{selectedPatient.patientName}</h2>
                </div>
                <span className="text-5xl font-light text-[#D4A574] opacity-20">#1</span>
              </div>

              <div className="grid grid-cols-3 gap-4 mb-8">
                <div className="bg-[#0a0a0a]/50 border border-[#2a2a2a] rounded-lg p-4">
                  <p className="text-xs text-[#8B8B8B] uppercase mb-2">Registration ID</p>
                  <p className="text-white font-mono">{regId}</p>
                </div>
                <div className="bg-[#0a0a0a]/50 border border-[#2a2a2a] rounded-lg p-4">
                  <p className="text-xs text-[#8B8B8B] uppercase mb-2">Doctor</p>
                  <p className="text-white">{doctorName}</p>
                </div>
                <div className="bg-[#0a0a0a]/50 border border-[#2a2a2a] rounded-lg p-4">
                  <p className="text-xs text-[#8B8B8B] uppercase mb-2">Appointment Time</p>
                  <p className="text-white">{appointmentTime}</p>
                </div>
              </div>

              {phone && (
                <div className="bg-[#0a0a0a]/50 border border-[#2a2a2a] rounded-lg p-4 mb-8">
                  <p className="text-xs text-[#8B8B8B] uppercase mb-2">Contact Number</p>
                  <p className="text-white text-lg font-mono">{phone}</p>
                </div>
              )}

              <div className="mb-8">
                <label className="block text-xs text-[#8B8B8B] uppercase mb-3 font-semibold">Patient Notes</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add observations, complaints, or special notes..."
                  className="w-full bg-[#0a0a0a] border-2 border-[#1a1a1a] rounded-lg p-4 text-white text-base placeholder-[#5a5a5a] focus:border-[#D4A574] outline-none transition-colors"
                  rows={5}
                />
              </div>
            </div>
            );
          })()}

          {/* Waiting Queue - Cards Grid */}
          {queue.length >= 1 && (
            <div>
              <h3 className="text-xl font-light text-white mb-4">Waiting Queue ({queue.length})</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {queue.map((patient, idx) => {
                  const prd = (patient as any).receptionData || {};
                  const pRegId = (patient as any).registrationId || patient.patientRegistrationId || prd.patientRegistrationId || '';
                  const pDoctorName = (patient as any).doctorName || prd.doctorName || '';
                  return (
                  <button
                    key={patient._id || (patient as any).id || idx}
                    onClick={() => handleSelectPatient(patient)}
                    className={`p-6 bg-[#0f0f0f] border rounded-lg hover:border-[#D4A574] hover:bg-[#1a1a1a] transition-all text-left ${selectedPatient && (selectedPatient._id === patient._id || (selectedPatient as any).id === (patient as any).id) ? 'border-[#D4A574] bg-[#1a1a1a]' : 'border-[#1a1a1a]'}`}
                  >
                    <div className="flex items-start justify-between mb-4">
                      <span className="text-5xl font-light text-[#D4A574] opacity-40">#{idx + 1}</span>
                      <span className="text-xs bg-[#D4A574]/20 text-[#D4A574] px-2 py-1 rounded-full font-semibold">
                        Waiting
                      </span>
                    </div>
                    <p className="text-white font-semibold text-lg mb-1">{patient.patientName}</p>
                    <p className="text-xs text-[#8B8B8B] mb-3">{pRegId}</p>
                    <p className="text-xs text-[#D4A574]">👨‍⚕️ {pDoctorName}</p>
                  </button>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
