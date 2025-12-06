import { useState, useEffect } from 'react';
import { Calendar, CheckCircle, Clock, Send, AlertCircle, TrendingUp } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { QueuedPatient, AppointmentStatus } from './queueTypes';

// Helper function to safely format date
const formatDate = (dateValue: any): string => {
  if (!dateValue) return 'Not set';
  
  // If it's already a readable string like "2025-11-29" or "29 Nov 2025", use it
  if (typeof dateValue === 'string') {
    // Check if it's an ISO date string
    const date = new Date(dateValue);
    if (!isNaN(date.getTime())) {
      return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
    }
    // If parsing fails, return the original string
    return dateValue;
  }
  
  return 'Not set';
};

// Helper function to safely format time
const formatTime = (timeValue: any): string => {
  if (!timeValue) return 'Not set';
  
  // If it's a time string like "10:30 AM" or "14:30", use it directly
  if (typeof timeValue === 'string') {
    // Check if it already looks like a time
    if (timeValue.match(/^\d{1,2}:\d{2}(\s?(AM|PM))?$/i)) {
      return timeValue;
    }
    
    // Try parsing as ISO date
    const date = new Date(timeValue);
    if (!isNaN(date.getTime())) {
      return date.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    }
    
    return timeValue;
  }
  
  return 'Not set';
};

// Helper to get a sortable date key
const getDateKey = (dateValue: any): string => {
  if (!dateValue) return '9999-99-99'; // Put items without date at the end
  
  if (typeof dateValue === 'string') {
    const date = new Date(dateValue);
    if (!isNaN(date.getTime())) {
      return date.toISOString().split('T')[0];
    }
    // Try to extract date from string
    return dateValue;
  }
  
  return '9999-99-99';
};

export function AppointmentQueueView() {
  const [appointments, setAppointments] = useState<QueuedPatient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedAppointment, setSelectedAppointment] = useState<QueuedPatient | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'booked' | 'in_progress' | 'completed'>('all');

  useEffect(() => {
    fetchAppointments();
    
    // Listen for storage changes from other components
    const handleStorageChange = () => {
      fetchAppointments();
    };
    
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      // Fetch appointments from backend (authoritative)
      const response = await fetch('http://localhost:8008/appointments');
      if (!response.ok) {
        throw new Error(`Failed to fetch appointments: ${response.status}`);
      }
      const data = await response.json();
      setAppointments(data.appointments || []);
    } catch (err) {
      // Surface the backend failure so the UI can show an error rather than silently using localStorage
      setError(err instanceof Error ? err.message : 'Failed to load appointments from server');
    } finally {
      setLoading(false);
    }
  };

  const pushToReception = async (appointment: QueuedPatient) => {
    // Prevent pushing if not in 'booked' status
    if (appointment.status !== 'booked') {
      alert(`Cannot send to reception: appointment is already ${appointment.status}`);
      return;
    }
    
    try {
      // Attempt to fetch patient's last visit from backend to pre-fill DEMOGRAPHIC data only
      // Clinical data (complaints, history) should be fresh for each new visit
      let patientHistory = null;
      try {
        const visitsResp = await fetch(`http://localhost:8008/patients/${encodeURIComponent(appointment.patientRegistrationId)}/visits`);
        if (visitsResp.ok) {
          const visitsJson = await visitsResp.json();
          if (visitsJson.visits && visitsJson.visits.length) {
            patientHistory = visitsJson.visits[visitsJson.visits.length - 1];
          }
        }
      } catch (e) {
        console.warn('Could not load patient visits from backend:', e);
      }

      let patientDataToAdd: any = { ...appointment };
      if (patientHistory) {
        const stages = patientHistory.stages || {};
        const lastReceptionData = stages.reception?.data;
        if (lastReceptionData && lastReceptionData.patientDetails) {
          // Only pre-fill DEMOGRAPHIC data that doesn't change between visits
          // DO NOT copy clinical data (presentingComplaints, medicalHistory, drugHistory)
          // Those should be fresh for each new visit
          patientDataToAdd = {
            ...patientDataToAdd,
            patientDetails: {
              ...patientDataToAdd.patientDetails || {},
              // Demographics that stay the same
              age: lastReceptionData.patientDetails.age || patientDataToAdd.patientDetails?.age,
              sex: lastReceptionData.patientDetails.sex || patientDataToAdd.patientDetails?.sex,
              bloodType: lastReceptionData.patientDetails.bloodType || patientDataToAdd.patientDetails?.bloodType,
              allergies: lastReceptionData.patientDetails.allergies || patientDataToAdd.patientDetails?.allergies,
              emergencyContact: lastReceptionData.patientDetails.emergencyContact || patientDataToAdd.patientDetails?.emergencyContact,
              address: lastReceptionData.patientDetails.address || patientDataToAdd.patientDetails?.address,
            },
            // Clinical data: Start fresh for new visit (empty defaults)
            presentingComplaints: {
              complaints: [],
              history: { severity: '', onset: '', aggravating: '', relieving: '', associated: '' },
              timeline: []
            },
            medicalHistory: {
              medical: [],
              surgical: [],
              familyHistory: '',
              socialHistory: { smoking: '', alcohol: '', exercise: '' }
            },
            drugHistory: {
              allergies: [],
              currentMeds: [],
              compliance: { adherenceRate: '', missedDoses: '', lastRefill: '' },
              previousMeds: ''
            },
          };
        }
      }

      const updated: QueuedPatient = {
        ...patientDataToAdd,
        status: 'reception_pending',
        receivedByReceptionAt: new Date().toISOString(),
      };

      const allAppointments = appointments.map(apt => apt._id === appointment._id ? updated : apt);
      setAppointments(allAppointments);

      // Create reception queue item on backend (authoritative)
      try {
        // Determine appointment identifier (backend accepts ObjectId or appointmentId)
        const apptId = appointment._id || appointment.appointmentId || appointment.id;
        const payload = {
          appointmentId: apptId,
          registrationId: appointment.patientRegistrationId,
          patientName: appointment.patientName,
          appointmentDate: appointment.appointmentDate,
          receptionData: patientDataToAdd
        };

        const resp = await fetch('http://localhost:8008/queue/reception', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
        });
        if (!resp.ok) {
          throw new Error(`Failed to queue reception (${resp.status})`);
        }
      } catch (e) {
        console.error('Failed to create reception queue item on backend:', e);
        alert('Failed to persist queue change to server. Please retry.');
        return;
      }

      // Notify other components to refresh (they fetch queues from backend)
      window.dispatchEvent(new CustomEvent('receptionQueueUpdated', { detail: { updated } }));

      setSelectedAppointment(null);
      alert('Appointment pushed to reception queue');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to push to reception');
    }
  };

  const getStatusColor = (status: AppointmentStatus) => {
    const colors: Record<AppointmentStatus, string> = {
      booked: 'bg-blue-900/20 border-blue-500/30 text-blue-300',
      reception_pending: 'bg-yellow-900/20 border-yellow-500/30 text-yellow-300',
      reception_completed: 'bg-green-900/20 border-green-500/30 text-green-300',
      opd_pending: 'bg-purple-900/20 border-purple-500/30 text-purple-300',
      opd_completed: 'bg-green-900/20 border-green-500/30 text-green-300',
      doctor_pending: 'bg-orange-900/20 border-orange-500/30 text-orange-300',
      doctor_completed: 'bg-green-900/20 border-green-500/30 text-green-300',
      discharged: 'bg-gray-900/20 border-gray-500/30 text-gray-300',
    };
    return colors[status];
  };

  const getStatusLabel = (status: AppointmentStatus) => {
    const labels: Record<AppointmentStatus, string> = {
      booked: '📋 Booked',
      reception_pending: '🔄 Pending Reception',
      reception_completed: '✅ Reception Done',
      opd_pending: '👁️ Pending OPD',
      opd_completed: '✅ OPD Done',
      doctor_pending: '👨‍⚕️ Pending Doctor',
      doctor_completed: '✅ Doctor Done',
      discharged: '🚪 Discharged',
    };
    return labels[status];
  };

  const filteredAppointments = appointments.filter(apt => {
    // Show all appointments based on tab selection
    if (activeTab === 'all') return true; // Show everything
    if (activeTab === 'booked') return apt.status === 'booked';
    if (activeTab === 'in_progress') return ['reception_pending', 'reception_completed', 'opd_pending', 'opd_completed', 'doctor_pending', 'doctor_completed'].includes(apt.status);
    if (activeTab === 'completed') return apt.status === 'discharged';
    return true;
  }).sort((a, b) => {
    // Sort by date (newest first)
    const dateA = getDateKey(a.appointmentDate);
    const dateB = getDateKey(b.appointmentDate);
    return dateB.localeCompare(dateA);
  });

  // Group appointments by date
  const groupedAppointments = filteredAppointments.reduce((groups: { [key: string]: QueuedPatient[] }, apt) => {
    const dateKey = formatDate(apt.appointmentDate);
    if (!groups[dateKey]) {
      groups[dateKey] = [];
    }
    groups[dateKey].push(apt);
    return groups;
  }, {});

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-[#0a0a0a]">
        <div className="text-center">
          <Clock className="w-12 h-12 text-[#D4A574] animate-spin mx-auto mb-4" />
          <p className="text-[#8B8B8B]">Loading appointments...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white p-8 ml-16">
      {/* Header */}
      <div className="mb-10">
        <h1 className="text-4xl font-light tracking-tight mb-2">Appointment Queue</h1>
        <div className="w-16 h-1 bg-gradient-to-r from-[#D4A574] to-transparent rounded-full"></div>
      </div>

      {error && (
        <div className="mb-8 bg-red-950/30 border border-red-900/50 rounded-xl p-4 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-400" />
          <p className="text-red-400 text-sm">{error}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left - Queue List */}
        <div className="lg:col-span-2 space-y-4">
          {/* Tabs */}
          <div className="flex gap-2 mb-6">
            {(['all', 'booked', 'in_progress', 'completed'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 rounded-lg font-medium text-sm transition-all ${
                  activeTab === tab
                    ? 'bg-[#D4A574] text-[#0a0a0a]'
                    : 'bg-[#1a1a1a] text-[#8B8B8B] hover:text-white'
                }`}
              >
                {tab === 'in_progress' ? 'In Progress' : tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>

          {filteredAppointments.length === 0 ? (
            <Card className="bg-[#0f0f0f] border border-[#1a1a1a] rounded-xl p-12 text-center">
              <Calendar className="w-12 h-12 text-[#5a5a5a] mx-auto mb-4" />
              <p className="text-[#8B8B8B]">No appointments in this queue</p>
            </Card>
          ) : (
            <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-4">
              {Object.entries(groupedAppointments).map(([dateLabel, dateAppointments]) => (
                <div key={dateLabel}>
                  {/* Date Header */}
                  <div className="flex items-center gap-3 mb-3 sticky top-0 bg-[#0a0a0a] py-2 z-10">
                    <Calendar className="w-4 h-4 text-[#D4A574]" />
                    <span className="text-[#D4A574] font-semibold text-sm">{dateLabel}</span>
                    <span className="text-[#5a5a5a] text-xs">({dateAppointments.length} appointment{dateAppointments.length !== 1 ? 's' : ''})</span>
                    <div className="flex-1 h-px bg-[#2a2a2a]"></div>
                  </div>
                  
                  {/* Appointments for this date */}
                  <div className="space-y-3">
                    {dateAppointments.map((appointment, idx) => (
                      <button
                        key={appointment._id || `apt-${idx}`}
                        onClick={() => setSelectedAppointment(appointment)}
                        className={`w-full text-left transition-all rounded-lg p-4 border ${
                          selectedAppointment?._id === appointment._id
                            ? 'bg-[#D4A574]/10 border-[#D4A574]'
                            : 'bg-[#0f0f0f] border-[#1a1a1a] hover:border-[#2a2a2a]'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <span className="text-white font-semibold">{appointment.patientName}</span>
                              <span className={`text-xs px-2 py-1 rounded-full border ${getStatusColor(appointment.status)}`}>
                                {getStatusLabel(appointment.status)}
                              </span>
                            </div>
                            <div className="text-xs text-[#8B8B8B] space-y-1">
                              <p>ID: <span className="text-[#D4A574] font-mono">{appointment.patientRegistrationId}</span></p>
                              <p>Doctor: {appointment.doctorName}</p>
                              <p>Time: {formatTime(appointment.appointmentTime)}</p>
                            </div>
                          </div>
                          <div className="text-right text-xs text-[#8B8B8B]">
                            Queue #{idx + 1}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right - Details & Actions */}
        <div className="lg:col-span-1">
          <div className="sticky top-8 bg-[#0f0f0f] border border-[#1a1a1a] rounded-xl p-8 h-fit">
            {selectedAppointment ? (
              <>
                <h2 className="text-lg font-medium text-white mb-6">Appointment Details</h2>

                <div className="space-y-6">
                  <div>
                    <p className="text-xs text-[#8B8B8B] uppercase mb-2">Patient</p>
                    <p className="text-white font-semibold">{selectedAppointment.patientName}</p>
                    <p className="text-xs text-[#D4A574] font-mono mt-1">{selectedAppointment.patientRegistrationId}</p>
                  </div>

                  <div>
                    <p className="text-xs text-[#8B8B8B] uppercase mb-2">Doctor</p>
                    <p className="text-white font-semibold">{selectedAppointment.doctorName}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-[#8B8B8B] uppercase mb-2">Date</p>
                      <p className="text-white text-sm">{formatDate(selectedAppointment.appointmentDate)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#8B8B8B] uppercase mb-2">Time</p>
                      <p className="text-white text-sm">{formatTime(selectedAppointment.appointmentTime)}</p>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs text-[#8B8B8B] uppercase mb-2">Status</p>
                    <p className={`text-xs px-3 py-1 rounded-full border w-fit ${getStatusColor(selectedAppointment.status)}`}>
                      {getStatusLabel(selectedAppointment.status)}
                    </p>
                  </div>

                  {selectedAppointment.phone && (
                    <div>
                      <p className="text-xs text-[#8B8B8B] uppercase mb-2">Phone</p>
                      <p className="text-white text-sm">{selectedAppointment.phone}</p>
                    </div>
                  )}

                  {selectedAppointment.status === 'booked' && (
                    <div className="pt-4 border-t border-[#2a2a2a]">
                      <Button
                        onClick={() => pushToReception(selectedAppointment)}
                        className="w-full bg-[#D4A574] hover:bg-[#C9955E] text-[#0a0a0a] font-semibold py-4 flex items-center justify-center gap-2 rounded-lg text-base"
                      >
                        <Send className="w-5 h-5" />
                        Push to Reception Queue
                      </Button>
                    </div>
                  )}

                  {selectedAppointment.status !== 'booked' && (
                    <div className="pt-4 border-t border-[#2a2a2a]">
                      <p className="text-xs text-[#8B8B8B] text-center">
                        Appointment status: <span className="text-[#D4A574]">{getStatusLabel(selectedAppointment.status)}</span>
                      </p>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="text-center py-8">
                <Calendar className="w-12 h-12 text-[#5a5a5a] mx-auto mb-4" />
                <p className="text-[#8B8B8B] text-sm">Select an appointment to view details</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
