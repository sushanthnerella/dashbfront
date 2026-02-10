import { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Calendar, CheckCircle2, Clock, Send, User, Search, Activity, 
  ChevronRight, ClipboardList, Phone, UserPlus, Zap, UserCircle, ExternalLink, GripVertical
} from 'lucide-react';
import API_ENDPOINTS from '../config/api';
import { Button } from './ui/button';
import { QueuedPatient } from './queueTypes';
import { PatientData } from './patient';

interface OperationsCenterProps {
  onPatientSelected?: (patient: any) => void;
  compact?: boolean;
  userRole?: string | null;
  onNavigateToPatient?: (patient: any) => void;
}

export function OperationsCenter({ onPatientSelected, compact, userRole, onNavigateToPatient }: OperationsCenterProps) {
  const [appointments, setAppointments] = useState<QueuedPatient[]>([]);
  const [receptionQueue, setReceptionQueue] = useState<QueuedPatient[]>([]);
  const [opdQueue, setOpdQueue] = useState<QueuedPatient[]>([]);
  const [doctorQueue, setDoctorQueue] = useState<QueuedPatient[]>([]);
  const [dischargedList, setDischargedList] = useState<QueuedPatient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<any | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedDate, setSelectedDate] = useState(() => {
    const d = new Date();
    const offset = d.getTimezoneOffset();
    return new Date(d.getTime() - (offset * 60 * 1000)).toISOString().split('T')[0];
  });
  const [loading, setLoading] = useState(true);
  const [viewFilter, setViewFilter] = useState<'all' | 'incoming' | 'at-desk' | 'discharged'>('all');

  // --- Resizable Sidebar Logic ---
  const [sidebarWidth, setSidebarWidth] = useState(350);
  const isResizing = useRef(false);

  const startResizing = useCallback(() => {
    isResizing.current = true;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  }, []);

  const stopResizing = useCallback(() => {
    isResizing.current = false;
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  }, []);

  const resize = useCallback((e: MouseEvent) => {
    if (isResizing.current) {
      setSidebarWidth(prev => {
        const newWidth = prev + e.movementX;
        if (newWidth < 280) return 280;
        if (newWidth > 800) return 800; // Allow wider expansion
        return newWidth;
      });
    }
  }, []);

  useEffect(() => {
    window.addEventListener('mousemove', resize);
    window.addEventListener('mouseup', stopResizing);
    return () => {
      window.removeEventListener('mousemove', resize);
      window.removeEventListener('mouseup', stopResizing);
    };
  }, [resize, stopResizing]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, [selectedDate]);

  const fetchData = async () => {
    try {
      // Fetch all simultaneously
      const [apptRes, recRes, opdRes, docRes, dischargedRes] = await Promise.all([
        fetch(API_ENDPOINTS.APPOINTMENTS),
        fetch(`${API_ENDPOINTS.QUEUE_RECEPTION}?status=waiting`),
        fetch(`${API_ENDPOINTS.QUEUE_OPD}?status=waiting`),
        fetch(`${API_ENDPOINTS.QUEUE_DOCTOR}?status=waiting`),
        fetch(`${API_ENDPOINTS.QUEUE_DOCTOR}?status=done`)
      ]);

      const apptData = await apptRes.json();
      const recData = await recRes.json();
      const opdData = await opdRes.json();
      const docData = await docRes.json();
      const dchData = await dischargedRes.json();

      // Debug: log counts and sample items so we can diagnose missing queue entries
      try {
        console.debug('OperationsCenter.fetchData: fetched', {
          appointments: (apptData.appointments || []).length,
          reception: (recData.items || []).length,
          opd: (opdData.items || []).length,
          doctor: (docData.items || []).length,
          discharged: (dchData.items || []).length,
          sampleReception: (recData.items || [])[0] || null,
          sampleOpd: (opdData.items || [])[0] || null,
          sampleDoctor: (docData.items || [])[0] || null
        });
      } catch (dbgErr) {
        // ignore logging errors
      }

      const rItems = recData.items || [];
      const oItems = opdData.items || [];
      const dItems = docData.items || [];
      const dcItems = dchData.items || [];

      // Create a set of registration IDs already in the clinical flow (OPD or Doctor)
      const inClinicalFlow = new Set([
        ...oItems.map((i: any) => i.patientRegistrationId || i.registrationId),
        ...dItems.map((i: any) => i.patientRegistrationId || i.registrationId)
      ]);

      // Create a set of IDs in OPD (to filter them out from Reception)
      const inOpd = new Set(oItems.map((i: any) => i.patientRegistrationId || i.registrationId));

      // Helper function to extract appointment date from queue item - TIMEZONE AWARE
      const getAppointmentDate = (item: any): string => {
        const rawDate = item.appointmentDate || (item.receptionData && item.receptionData.appointmentDate) || '';
        if (!rawDate) return '';
        try {
           const d = new Date(rawDate);
           if (isNaN(d.getTime())) return rawDate.split('T')[0];
           // Adjust to local timezone so late-night UTC (early morning local) matches the correct local date
           const offset = d.getTimezoneOffset(); 
           const local = new Date(d.getTime() - (offset * 60 * 1000));
           return local.toISOString().split('T')[0];
        } catch (e) { return rawDate.split('T')[0]; }
      };

      // Filter appointments for the selected date
      const todayAppts = (apptData.appointments || []).filter((a: any) => {
        const regId = a.patientRegistrationId || a.registrationId;
        
        // normalize for comparison
        const normalizedApptDate = getAppointmentDate(a);
        
        // Show all non-cancelled appointments in Scheduled section for the selected date
        // Note: Removed 'alreadyInTodaysClinicalFlow' check to ensure patients always appear in the master list
        const isNotCancelled = a.status !== 'cancelled';
        
        return normalizedApptDate === selectedDate && isNotCancelled;
      });

      // Filter Reception Queue: Show all currently waiting at reception for selected date
      const filteredRec = rItems.filter((ri: any) => {
        const itemDate = getAppointmentDate(ri);
        return itemDate === selectedDate;
      });

      // Filter OPD Queue: Only show if appointment is on selected date
      // Note: We removed the check for 'inDoctor' to ensure patients show up in OPD queue even if there are stale entries in the Doctor queue.
      const filteredOpd = oItems.filter((oi: any) => {
        const itemDate = getAppointmentDate(oi);
        return itemDate === selectedDate;
      });

      // Filter Doctor Queue: Only show appointments for selected date
      const filteredDoctor = dItems.filter((di: any) => {
        const itemDate = getAppointmentDate(di);
        return itemDate === selectedDate;
      });

      // Filter Discharged List: Only show appointments for selected date
      const filteredDischarged = dcItems.filter((dci: any) => {
        const itemDate = getAppointmentDate(dci);
        return itemDate === selectedDate;
      });

      setAppointments(todayAppts);
      setReceptionQueue(filteredRec);
      setOpdQueue(filteredOpd);
      setDoctorQueue(filteredDoctor);
      setDischargedList(filteredDischarged);
      setLoading(false);
    } catch (err) {
      console.error('Error fetching operations data:', err);
      setLoading(false);
    }
  };

  const pushToReception = async (patient: any) => {
    try {
      const pId = patient._id || patient.id;
      // Prevent duplicate push
      const checkExists = await fetch(`${API_ENDPOINTS.QUEUE_RECEPTION}?registrationId=${patient.patientRegistrationId}`);
      const checkData = await checkExists.json();
      if (checkData.items && checkData.items.some((i:any) => (i.status === 'waiting' || !i.status))) {
        alert('Patient already at reception desk.');
        return;
      }

      const payload = {
        appointmentId: pId || patient.appointmentId,
        registrationId: patient.patientRegistrationId,
        patientName: patient.patientName,
        appointmentDate: patient.appointmentDate,
        receptionData: patient
      };

      const resp = await fetch(API_ENDPOINTS.QUEUE_RECEPTION, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!resp.ok) throw new Error('Failed to mark arrival');
      
      // Notify dashboard to update stats
      window.dispatchEvent(new CustomEvent('receptionQueueUpdated', { 
        detail: { registrationId: patient.patientRegistrationId, action: 'arrival' } 
      }));

      fetchData();
      setSelectedPatient(null);
      alert('Patient arrival marked successfully');
    } catch (err) {
      alert('Error marking arrival');
    }
  };

  const completeCheckIn = async () => {
    if (!selectedPatient) return;

    try {
      const qid = selectedPatient._id || selectedPatient.id;
      if (!qid) {
        console.error('Patient object missing ID:', selectedPatient);
        throw new Error('Queue ID missing');
      }

      // Prepare payload for backend 
      // The backend action "reception_done" handles updating patient file AND pushing to OPD
      const payload = { 
        status: 'done', 
        action: 'reception_done',
        receptionData: { 
          notes,
          timestamp: new Date().toISOString(),
          processedBy: 'Reception Desk'
        },
        completedAt: new Date().toISOString()
      };

      const resp = await fetch(API_ENDPOINTS.QUEUE_RECEPTION_ITEM(qid), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!resp.ok) {
        const errData = await resp.json().catch(() => ({}));
        throw new Error(errData.detail || 'Reception update failed');
      }

      // Notify other components (Dashboard counts etc)
      window.dispatchEvent(new CustomEvent('receptionQueueUpdated', { 
        detail: { registrationId: selectedPatient.patientRegistrationId || selectedPatient.registrationId } 
      }));
      
      fetchData();
      setSelectedPatient(null);
      setNotes('');
      alert('Patient successfully pushed to OPD / Doctor Dashboard');
    } catch (err: any) {
      console.error('Check-in error:', err);
      alert(`Check-in failed: ${err.message}`);
    }
  };

  const removeFromQueue = async (patient: any) => {
    if (!confirm(`Are you sure you want to remove ${patient.patientName} from the current queue? This will cancel their current session.`)) return;

    try {
      const qid = patient._id || patient.id;
      let endpoint = '';
      
      if (patient.level === 'Reception') endpoint = API_ENDPOINTS.QUEUE_RECEPTION_ITEM(qid);
      else if (patient.level === 'OPD') endpoint = API_ENDPOINTS.QUEUE_OPD_ITEM(qid);
      else if (patient.level === 'Doctor') endpoint = API_ENDPOINTS.QUEUE_DOCTOR_ITEM(qid);
      
      if (!endpoint) return;

      const resp = await fetch(endpoint, { method: 'DELETE' });
      if (!resp.ok) throw new Error('Failed to remove from queue');

      alert('Patient removed from queue successfully');
      fetchData();
      setSelectedPatient(null);
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  };

  // Build raw list with proper deduplication
  // Priority: Discharged > Doctor > OPD > Reception > Scheduled
  // A patient should only appear ONCE at their highest completed stage
  const buildDeduplicatedList = () => {
    const patientMap = new Map<string, any>();
    const levelPriority: Record<string, number> = {
      'Discharged': 5,
      'Doctor': 4,
      'OPD': 3,
      'Reception': 2,
      'Scheduled': 1
    };

    const addOrUpdate = (patient: any, level: string) => {
      const regId = patient.patientRegistrationId || patient.registrationId || 
                    (patient.receptionData?.patientDetails?.registrationId) || 
                    (patient.receptionData?.patientRegistrationId) || '';
      if (!regId) return;

      const existing = patientMap.get(regId);
      const newPriority = levelPriority[level] || 0;
      const existingPriority = existing ? (levelPriority[existing.level] || 0) : 0;

      // Only update if new level has higher priority
      if (!existing || newPriority > existingPriority) {
        patientMap.set(regId, { ...patient, level, patientRegistrationId: regId });
      }
    };

    // Add in order of lowest to highest priority (so higher priority overwrites)
    appointments.forEach(p => addOrUpdate(p, (p as any).queueStatus || 'Scheduled'));
    receptionQueue.forEach(p => addOrUpdate(p, 'Reception'));
    opdQueue.forEach(p => addOrUpdate(p, 'OPD'));
    // Filter doctorQueue to only include status='waiting' items (double-check frontend side)
    doctorQueue.filter(p => (p as any).status === 'waiting' || !(p as any).status).forEach(p => addOrUpdate(p, 'Doctor'));
    // Discharged list has status='done'
    dischargedList.filter(p => (p as any).status === 'done').forEach(p => addOrUpdate(p, 'Discharged'));

    return Array.from(patientMap.values());
  };

  const rawList = buildDeduplicatedList();

  const counts = {
    Scheduled: rawList.filter(p => p.level === 'Scheduled').length,
    Reception: rawList.filter(p => p.level === 'Reception').length,
    OPD: rawList.filter(p => p.level === 'OPD').length,
    Doctor: rawList.filter(p => p.level === 'Doctor').length
  };

  const filteredList = rawList
    .filter(p => {
      const search = searchQuery.trim().toLowerCase();
      const pName = (p.patientName || '').toLowerCase();
      const pRegId = (p.patientRegistrationId || p.registrationId || '').toLowerCase();
      const matchesSearch = pName.includes(search) || pRegId.includes(search);
      
      const rawDate = p.appointmentDate || (p.receptionData && p.receptionData.appointmentDate) || '';
      const itemDate = rawDate.split('T')[0].split(' ')[0].trim();
      const isToday = !itemDate || itemDate === selectedDate;
      
      if (viewFilter === 'incoming') return matchesSearch && p.level === 'Scheduled' && isToday;
      if (viewFilter === 'at-desk') return matchesSearch && ['Reception', 'OPD', 'Doctor'].includes(p.level) && isToday;
      if (viewFilter === 'discharged') return matchesSearch && p.level === 'Discharged' && isToday;
      
      return matchesSearch && isToday; // Show all patients including discharged
    })
    .sort((a, b) => {
      const levelPriority: Record<string, number> = {
        'Doctor': 0,
        'OPD': 1,
        'Reception': 2,
        'Scheduled': 3,
        'Discharged': 4
      };
      return (levelPriority[a.level] || 99) - (levelPriority[b.level] || 99);
    });

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[500px]">
        <div className="w-10 h-10 border-4 border-[#D4A574]/20 border-t-[#D4A574] rounded-full animate-spin mb-4"></div>
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#444]">Syncing Operations Center...</p>
      </div>
    );
  }

  return (
    <div className="p-1 animate-in fade-in duration-700">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="flex flex-col items-start gap-0.5">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Operations <span className="text-[#D4A574]">Hub</span>
            </h1>
            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-green-500/10 border border-green-500/20 rounded-full">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
              </span>
              <span className="text-[10px] uppercase tracking-[0.2em] text-green-500 font-black">Live Flow</span>
            </div>
          </div>
          <p className="text-[11px] text-[#6B6B6B] font-medium tracking-wide">REAL-TIME CLINIC PATIENT MONITORING</p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="relative group">
            <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#444] group-hover:text-[#D4A574] transition-colors" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl pl-12 pr-4 h-12 w-44 text-sm text-white focus:border-[#D4A574]/50 transition-all outline-none [color-scheme:dark]"
            />
          </div>

          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#444]" />
            <input
              type="text"
              placeholder="Search patients..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl pl-12 pr-4 h-12 w-64 text-sm text-white focus:border-[#D4A574]/50 transition-all outline-none"
            />
          </div>
          
          <div className="flex bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl p-1">
            {(['all', 'incoming', 'at-desk', 'discharged'] as const).map(f => (
              <button
                key={f}
                onClick={() => setViewFilter(f)}
                className={`px-4 py-2 rounded-xl text-[9px] font-bold uppercase tracking-widest transition-all ${
                  viewFilter === f ? 'bg-[#D4A574] text-[#0a0a0a] shadow-lg shadow-[#D4A574]/20' : 'text-[#444] hover:text-white'
                }`}
              >
                {f.replace('-', ' ')}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className={compact ? "flex flex-col gap-4" : "flex gap-0 items-stretch relative"}>
        {/* Patient Sidebar - Persistent width */}
        <div style={!compact ? { width: sidebarWidth, flexShrink: 0 } : { width: '100%' }} className="flex flex-col">
          <div className="w-full">
          {/* Queue Summary */}
          <div className="bg-[#0f0f0f] border border-[#1a1a1a] rounded-2xl p-4 mb-4 grid grid-cols-2 gap-2">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-400">{counts.Scheduled}</div>
              <div className="text-[8px] text-[#444] uppercase font-bold tracking-widest">Scheduled</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-400">{counts.Reception}</div>
              <div className="text-[8px] text-[#444] uppercase font-bold tracking-widest">Reception</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-400">{counts.OPD}</div>
              <div className="text-[8px] text-[#444] uppercase font-bold tracking-widest">OPD</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-400">{counts.Doctor}</div>
              <div className="text-[8px] text-[#444] uppercase font-bold tracking-widest">Doctor</div>
            </div>
          </div>

          <div className={compact ? "space-y-3" : "space-y-4 max-h-[calc(100vh-450px)] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-[#1a1a1a]"}>
            {filteredList.length === 0 ? (
               <div className="h-[400px] flex flex-col items-center justify-center bg-[#0a0a0a] border border-dashed border-[#1a1a1a] rounded-[40px] opacity-40">
                  <UserPlus className="w-10 h-10 text-[#333] mb-4" />
                  <p className="text-[#444] uppercase tracking-widest font-bold text-[9px]">Empty Queue</p>
               </div>
            ) : (
              filteredList.map((p, idx) => {
                const pId = p._id || (p as any).id;
                const isSelected = (selectedPatient?._id || selectedPatient?.id) === pId;
                
                // Detailed sub-status for the stage
                const getSubStatus = (level: string) => {
                  switch(level) {
                    case 'Scheduled': return 'Reserved';
                    case 'Reception': return 'At Front Desk';
                    case 'OPD': return 'Screening / Testing';
                    case 'Doctor': return 'Consul. in Progress';
                    case 'Discharged': return 'Consultation Done';
                    default: return 'Active';
                  }
                };

                return (
                  <button
                    key={pId || `idx-${idx}`}
                    onClick={async () => {
                        setSelectedPatient(p);
                        setNotes((p as any).receptionNotes || '');
                        // Normalize registrationId/name from nested receptionData so parent callbacks can navigate
                        const rd = (p as any).receptionData || {};
                        const rdPatientDetails = rd.patientDetails || {};
                        const regId = p.patientRegistrationId || p.registrationId || rd.patientRegistrationId || rdPatientDetails.registrationId || '';
                        const name = p.patientName || rdPatientDetails.name || '';
                        
                        // AUTO-PUSH LOGIC:
                        // 1. Reception Auto-Push (Scheduled -> Reception)
                        if (userRole === 'receptionist' || userRole === 'reception') {
                          if (p.level === 'Scheduled') {
                            try {
                              const checkExists = await fetch(`${API_ENDPOINTS.QUEUE_RECEPTION}?registrationId=${regId}`);
                              const checkData = await checkExists.json();
                              const todayStr = selectedDate; 
                              const alreadyQueuedToday = checkData.items && checkData.items.some((i:any) => {
                                const iDate = i.appointmentDate || (i.receptionData && i.receptionData.appointmentDate) || '';
                                return (i.status === 'waiting' || !i.status) && iDate.startsWith(todayStr);
                              });
                              if (!alreadyQueuedToday) {
                                  await fetch(API_ENDPOINTS.QUEUE_RECEPTION, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
                                    appointmentId: pId || p.appointmentId, registrationId: regId, patientName: name, appointmentDate: p.appointmentDate, receptionData: p
                                  })});
                                  window.dispatchEvent(new CustomEvent('receptionQueueUpdated', { detail: { registrationId: regId, action: 'arrival' } }));
                                  setTimeout(fetchData, 400); 
                              }
                            } catch (err) { console.warn('Auto-Reception pull failed', err); }
                          }
                        }

                        // 2. OPD Auto-Push (Reception/Scheduled -> OPD)
                        if (userRole === 'opd') {
                           if (p.level === 'Reception' || p.level === 'Scheduled') {
                              try {
                                 // If at Reception, complete it to move to OPD
                                 if (p.level === 'Reception') {
                                    // Complete Reception (pushes to OPD)
                                    await fetch(API_ENDPOINTS.QUEUE_RECEPTION_ITEM(pId), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ 
                                      status: 'done', action: 'reception_done', completedAt: new Date().toISOString(), 
                                      receptionData: { notes: 'Auto-pulled by OPD', processedBy: 'OPD Staff', timestamp: new Date().toISOString() } 
                                    })});
                                 } else {
                                    // Directly add to Reception THEN complete it immediately to get to OPD
                                    // For simplicity and speed in this demo, we might just assume pushing via reception API 
                                    // But correctness requires the standard flow. 
                                    // A safer shortcut is to just push to OPD directly if your backend supports it, 
                                    // but let's stick to the flow: Scheduled -> Reception -> Done(OPD)
                                    // ... implementing "Super Push" for OPD user pulling a Scheduled patient:
                                    const recResp = await fetch(API_ENDPOINTS.QUEUE_RECEPTION, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
                                      appointmentId: pId || p.appointmentId, registrationId: regId, patientName: name, appointmentDate: p.appointmentDate, receptionData: p
                                    })});
                                    if(recResp.ok) {
                                       // immediately mark done
                                       const json = await recResp.json();
                                       const newId = json.id || json._id; // assume backend returns created ID, if not we might need to query.
                                       if(newId) {
                                          await fetch(API_ENDPOINTS.QUEUE_RECEPTION_ITEM(newId), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ 
                                            status: 'done', action: 'reception_done', completedAt: new Date().toISOString()
                                          })});
                                       } else {
                                          // Fallback if backend doesn't return ID: Refresh and let user click again or try query
                                          console.warn("Backend didn't return ID for immediate push");
                                       }
                                    }
                                 }
                                 window.dispatchEvent(new CustomEvent('receptionQueueUpdated')); 
                                 window.dispatchEvent(new CustomEvent('opdQueueUpdated')); 
                                 setTimeout(fetchData, 600);
                              } catch(err) { console.warn('Auto-OPD pull failed', err); }
                           }
                        }

                        // 3. Doctor Auto-Push (OPD -> Doctor)
                         if (userRole === 'doctor') {
                           if (p.level === 'OPD') {
                              try {
                                 await fetch(API_ENDPOINTS.QUEUE_OPD_ITEM(pId), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ 
                                   status: 'done', action: 'opd_done', completedAt: new Date().toISOString(),
                                   opdData: { findings: 'Auto-pulled by Doctor' } 
                                 })});
                                 window.dispatchEvent(new CustomEvent('opdQueueUpdated')); 
                                 setTimeout(fetchData, 600);
                              } catch(err) { console.warn('Auto-Doctor pull failed', err); }
                           }
                        }

                        // Add discharge status to the enriched object
                        const isDischargedPatient = p.level === 'Discharged';
                        const enriched = { ...p, patientRegistrationId: regId, patientName: name, isDischargedPatient };
                        // Call both callbacks if available so both compact and non-compact parents receive the event
                        if (onPatientSelected) {
                          try { onPatientSelected(enriched); } catch (e) { console.error('onPatientSelected callback failed', e); }
                        }
                        if (onNavigateToPatient) {
                          try { onNavigateToPatient(enriched); } catch (e) { console.error('onNavigateToPatient callback failed', e); }
                        }
                    }}
                    className={`relative w-full text-left p-3.5 rounded-[20px] border transition-all duration-300 ${
                      isSelected ? 'bg-[#121212] border-[#D4A574] shadow-2xl shadow-[#D4A574]/10' : 'bg-[#0f0f0f] border-[#1a1a1a] hover:border-[#2a2a2a]'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-2.5">
                      <div className="flex flex-col gap-1.5 flex-1">
                        {/* Status Badge - Main Location */}
                        <div className={`w-fit px-3 py-1.5 rounded-lg text-[9px] font-extrabold uppercase tracking-widest border-2 inline-flex items-center gap-1.5 shadow-md ${
                          p.level === 'Doctor' ? 'bg-red-600/40 border-red-500 text-red-50 shadow-red-500/40' :
                          p.level === 'OPD' ? 'bg-orange-600/40 border-orange-500 text-orange-50 shadow-orange-500/40' :
                          p.level === 'Reception' ? 'bg-green-600/40 border-green-500 text-green-50 shadow-green-500/40' :
                          p.level === 'Discharged' ? 'bg-slate-600/40 border-slate-500 text-slate-50 shadow-slate-500/40' :
                          'bg-blue-600/40 border-blue-500 text-blue-50 shadow-blue-500/40'
                        }`}>
                          <span className={`w-2 h-2 rounded-full animate-pulse ${
                            p.level === 'Doctor' ? 'bg-red-400' :
                            p.level === 'OPD' ? 'bg-orange-400' :
                            p.level === 'Reception' ? 'bg-green-400' :
                            p.level === 'Discharged' ? 'bg-slate-400' :
                            'bg-blue-400'
                          }`}></span>
                          📍 {p.level}
                        </div>
                        {/* Sub Status - Detailed Activity */}
                        <span className="text-[7px] text-[#D4A574] font-semibold uppercase tracking-wide ml-0.5">
                          → {getSubStatus(p.level)}
                        </span>
                      </div>
                      <span className="text-[7px] text-[#555] font-mono lowercase whitespace-nowrap ml-2">
                        {p.appointmentTime || p.checkInTime || '⏱ walk-in'}
                      </span>
                    </div>
                    
                    <h3 className="text-white font-bold text-sm leading-tight mb-0.5 truncate">{p.patientName}</h3>
                    <p className="text-[9px] font-mono text-[#444]">{p.patientRegistrationId || 'ID PENDING'}</p>

                    {isSelected && (
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 bg-[#D4A574]/10 rounded-full animate-in zoom-in">
                        <ChevronRight className="w-4 h-4 text-[#D4A574]" />
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Resizer Handle */}
      {!compact && (
        <div 
            className="w-4 flex justify-center items-center cursor-col-resize hover:bg-[#D4A574]/5 active:bg-[#D4A574]/10 transition-colors z-10 flex-shrink-0 self-stretch group select-none"
            onMouseDown={startResizing}
        >
            <div className="w-[1px] h-12 bg-[#222] group-hover:bg-[#D4A574] transition-colors rounded-full"></div>
        </div>
      )}

        {/* Dynamic Context Panel */}
        {!compact && (
        <div className="flex-1 w-full min-w-0">
          {selectedPatient ? (
            <div className="bg-[#050505] border border-[#1a1a1a] rounded-[32px] overflow-hidden shadow-2xl animate-in fade-in slide-in-from-right-4 duration-500">
               <div className="p-6">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-14 h-14 bg-[#1a1a1a] rounded-[20px] flex items-center justify-center border-2 border-[#D4A574]/10">
                       <UserCircle className="w-7 h-7 text-[#D4A574]/40" />
                    </div>
                    <div>
                      <p className="text-[9px] font-bold text-[#D4A574] uppercase tracking-[0.3em] mb-0.5">Active Record</p>
                      <h2 className="text-2xl font-bold text-white tracking-tight">{selectedPatient.patientName}</h2>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-[10px] font-mono text-[#555]">{selectedPatient.patientRegistrationId || selectedPatient.registrationId}</span>
                        <div className="w-1 h-1 bg-[#222] rounded-full"></div>
                        <span className="text-[10px] text-[#555]">{selectedPatient.phone || 'No phone'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                     <div className="space-y-6">
                       <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-5 rounded-[28px] relative overflow-hidden group">
                          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                             <Zap className="w-12 h-12 text-[#D4A574]" />
                          </div>
                          <h4 className="text-[9px] font-bold text-[#D4A574] uppercase tracking-widest mb-4">Workflow Status</h4>
                          
                          <div className="space-y-4">
                            <div className="flex items-center justify-between">
                               <p className="text-[#6B6B6B] text-xs">Appointment</p>
                               <span className="text-white text-xs font-bold">{selectedPatient.appointmentTime || 'Walk-in'}</span>
                            </div>
                            <div className="flex items-center justify-between">
                               <p className="text-[#6B6B6B] text-xs">Specialist</p>
                               <span className="text-white text-xs font-bold">{selectedPatient.doctorName || 'Not Set'}</span>
                            </div>
                            <div className="flex items-center justify-between">
                               <p className="text-[#6B6B6B] text-xs">Category</p>
                               <span className="text-[10px] px-2 py-0.5 bg-[#1a1a1a] rounded text-white font-mono uppercase">Consultation</span>
                            </div>
                          </div>
                       </div>

                       {!!(selectedPatient as any).receptionData ? (
                         <div className="space-y-3">
                           <div className="flex items-center gap-2 px-2">
                              <ClipboardList className="w-3.5 h-3.5 text-[#D4A574]" />
                              <label className="text-[9px] font-bold text-[#6B6B6B] uppercase tracking-widest">Reception Remarks</label>
                           </div>
                           <textarea
                             value={notes}
                             onChange={(e) => setNotes(e.target.value)}
                             placeholder="Enter arrival observations..."
                             className="w-full bg-[#0a0a0a] border border-[#1a1a1a] rounded-[24px] p-4 text-white text-sm focus:border-[#D4A574]/50 transition-all outline-none resize-none h-32"
                           />
                         </div>
                       ) : (
                         <div className="p-6 bg-blue-500/5 border border-dashed border-blue-500/20 rounded-[32px] text-center">
                            <Clock className="w-6 h-6 text-blue-500/40 mx-auto mb-3" />
                            <p className="text-blue-400 text-[10px] font-bold uppercase tracking-widest">Upcoming Arrival</p>
                            <p className="text-[#555] text-[10px] mt-1.5 leading-relaxed">The patient has not arrived at the desk yet.</p>
                         </div>
                       )}
                     </div>

                     <div className="flex flex-col justify-end gap-4">
                        {selectedPatient.level === 'Discharged' ? (
                          <div className="p-8 bg-green-500/5 border border-dashed border-green-500/20 rounded-[32px] text-center">
                            <CheckCircle2 className="w-8 h-8 text-green-500/40 mx-auto mb-3" />
                            <p className="text-green-500 text-[10px] font-bold uppercase tracking-widest">Consultation Finished</p>
                            <p className="text-[#555] text-[10px] mt-1.5 leading-relaxed">This patient session has been completed and discharged by the physician.</p>
                            <Button
                                onClick={() => {
                                  if (!selectedPatient) return;
                                  const rd = (selectedPatient as any).receptionData || {};
                                  const rdPatientDetails = rd.patientDetails || {};
                                  const regId = selectedPatient.patientRegistrationId || selectedPatient.registrationId || rd.patientRegistrationId || rdPatientDetails.registrationId || '';
                                  const name = selectedPatient.patientName || rdPatientDetails.name || '';
                                  onPatientSelected && onPatientSelected({ ...selectedPatient, patientRegistrationId: regId, patientName: name });
                                }}
                              className="w-full mt-4 h-12 bg-[#0a0a0a] border border-[#1a1a1a] text-white text-[10px] font-bold rounded-xl flex items-center justify-center gap-2 uppercase tracking-widest"
                            >
                              View Records (Read-only)
                              <ExternalLink className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        ) : !!(selectedPatient as any).receptionData ? (
                          <div className="space-y-3">
                            <div className="p-4 bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl">
                              <div className="flex items-center gap-2 text-green-500 mb-1">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span className="text-[9px] font-bold uppercase tracking-widest">{selectedPatient.level === 'Reception' ? 'Waiting at Reception' : 'Ready for Documentation'}</span>
                              </div>
                              <p className="text-[#555] text-[10px] leading-relaxed">Checking in will open the patient's record for documentation.</p>
                            </div>
                            <div className="flex flex-col gap-2">
                              <Button
                                onClick={() => {
                                  if (!selectedPatient) return;
                                  const rd = (selectedPatient as any).receptionData || {};
                                  const rdPatientDetails = rd.patientDetails || {};
                                  const regId = selectedPatient.patientRegistrationId || selectedPatient.registrationId || rd.patientRegistrationId || rdPatientDetails.registrationId || '';
                                  const name = selectedPatient.patientName || rdPatientDetails.name || '';
                                  onPatientSelected && onPatientSelected({ ...selectedPatient, patientRegistrationId: regId, patientName: name });
                                }}
                                className="w-full h-14 bg-gradient-to-r from-[#D4A574] to-[#C89B67] text-[#0a0a0a] text-xs font-bold rounded-2xl shadow-2xl shadow-[#D4A574]/20 flex items-center justify-center gap-2 uppercase tracking-widest"
                              >
                                Open for Documentation
                                <Send className="w-4 h-4" />
                              </Button>
                              <Button
                                onClick={() => {
                                  if (!selectedPatient) return;
                                  const rd = (selectedPatient as any).receptionData || {};
                                  const rdPatientDetails = rd.patientDetails || {};
                                  const regId = selectedPatient.patientRegistrationId || selectedPatient.registrationId || rd.patientRegistrationId || rdPatientDetails.registrationId || '';
                                  const name = selectedPatient.patientName || rdPatientDetails.name || '';
                                  onNavigateToPatient && onNavigateToPatient({ ...selectedPatient, patientRegistrationId: regId, patientName: name });
                                }}
                                className="w-full h-12 bg-[#1a1a1a] border border-[#2a2a2a] hover:border-[#D4A574]/30 text-white text-xs font-bold rounded-2xl transition-all flex items-center justify-center gap-2 uppercase tracking-widest"
                              >
                                View Patient Records
                                <ExternalLink className="w-4 h-4" />
                              </Button>
                              <button 
                                onClick={() => removeFromQueue(selectedPatient)}
                                className="w-full p-4 rounded-2xl bg-red-500/5 border border-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-all text-[10px] font-bold uppercase tracking-widest border-dashed"
                              >
                                Cancel Session / Remove Patient
                              </button>
                            </div>
                          </div>
                        ) : (
                          <Button
                            onClick={() => pushToReception(selectedPatient)}
                            className="w-full h-14 bg-[#0a0a0a] border border-[#D4A574]/20 hover:border-[#D4A574] text-[#D4A574] text-xs font-bold rounded-2xl transition-all flex items-center justify-center gap-2 uppercase tracking-widest"
                          >
                            Mark Patient Arrived
                            <Zap className="w-4 h-4 fill-[#D4A574]" />
                          </Button>
                        )}
                        
                        <button 
                          onClick={() => setSelectedPatient(null)}
                          className="text-[9px] text-[#444] hover:text-white uppercase font-bold tracking-widest text-center"
                        >
                           Dismiss Preview
                        </button>
                     </div>
                  </div>
               </div>
            </div>
          ) : (
            <div className="h-[500px] flex flex-col items-center justify-center bg-[#0a0a0a] border border-[#1a1a1a] rounded-[32px] border-dashed">
              <div className="w-12 h-12 bg-[#0f0f0f] rounded-xl flex items-center justify-center mb-4 border border-[#1a1a1a]">
                 <Activity className="w-5 h-5 text-[#222]" />
              </div>
              <p className="text-[#222] uppercase tracking-[0.4em] font-bold text-[9px]">Unified Operations Desk</p>
              <p className="text-[#1a1a1a] text-[10px] mt-3 px-10 text-center max-w-sm">Select a patient to handle check-ins.</p>
            </div>
          )}
        </div>
        )}
      </div>
    </div>
  );
}
