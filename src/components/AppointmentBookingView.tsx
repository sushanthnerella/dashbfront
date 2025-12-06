import { useState, useEffect } from 'react';
import { Search, Calendar, Clock, Users, X, Plus, AlertCircle, CheckCircle } from 'lucide-react';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { Card } from './ui/card';

interface Doctor {
  id: string;
  name: string;
  specialization: string;
  available: boolean;
}

interface TimeSlot {
  time: string;
  available: boolean;
}

interface Appointment {
  _id: string;
  patientRegistrationId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  appointmentDate: string;
  appointmentTime: string;
  status: 'scheduled' | 'completed' | 'cancelled';
}

interface Patient {
  _id: string;
  name: string;
  registrationId: string;
  contactInfo?: {
    phone?: string;
    email?: string;
  };
}

export function AppointmentBookingView() {
  // Patient Selection
  const [patientSearch, setPatientSearch] = useState('');
  const [searchResults, setSearchResults] = useState<Patient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [isNewPatient, setIsNewPatient] = useState(false);
  const [newPatientName, setNewPatientName] = useState('');
  const [newPatientPhone, setNewPatientPhone] = useState('');
  const [newPatientEmail, setNewPatientEmail] = useState('');
  const [newRegistrationId, setNewRegistrationId] = useState<string | null>(null);

  // Appointment Details
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [appointmentDate, setAppointmentDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);
  const [bookedAppointments, setBookedAppointments] = useState<Appointment[]>([]);

  // UI State
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);

  // Initialize doctors
  useEffect(() => {
    const mockDoctors: Doctor[] = [
      { id: '1', name: 'Dr. Rajesh Sharma', specialization: 'Ophthalmology', available: true },
      { id: '2', name: 'Dr. Priya Patel', specialization: 'Optometry', available: true },
      { id: '3', name: 'Dr. Amit Kumar', specialization: 'Pediatric Eye Care', available: true },
      { id: '4', name: 'Dr. Neha Singh', specialization: 'Cornea & Refractive Surgery', available: true },
      { id: '5', name: 'Dr. Vikram Gupta', specialization: 'Retina Specialist', available: true },
    ];
    setDoctors(mockDoctors);
  }, []);

  // Fetch appointments when date changes
  useEffect(() => {
    if (appointmentDate) {
      fetchBookedAppointments(appointmentDate);
      generateTimeSlots(appointmentDate);
    }
  }, [appointmentDate]);

  const generateTimeSlots = (date: string) => {
    const slots: TimeSlot[] = [];
    const startHour = 9;
    const endHour = 17;

    for (let hour = startHour; hour < endHour; hour++) {
      const time = `${String(hour).padStart(2, '0')}:00`;
      slots.push({ time, available: true });
      const halfTime = `${String(hour).padStart(2, '0')}:30`;
      slots.push({ time: halfTime, available: true });
    }

    setTimeSlots(slots);
    setSelectedTime('');
  };

  const fetchBookedAppointments = async (date: string) => {
    try {
      // Fetch appointments from backend and filter by date
      try {
        const response = await fetch('http://localhost:8008/appointments');
        if (response.ok) {
          const data = await response.json();
          const appointments = data.appointments || [];
          const dateStr = new Date(date).toDateString();
          const dayAppointments = appointments.filter(
            (apt: Appointment) => new Date(apt.appointmentDate).toDateString() === dateStr
          );
          setBookedAppointments(dayAppointments);
          return;
        }
      } catch (err) {
        console.warn('Could not fetch appointments from backend, fallback disabled:', err);
      }
      // If backend fetch fails, leave bookedAppointments empty and surface an error
      setBookedAppointments([]);
    } catch (err) {
      console.error('Error fetching appointments:', err);
    }
  };

  const searchPatients = async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    setSearching(true);
    try {
      const response = await fetch(`http://127.0.0.1:8008/patients/search?q=${encodeURIComponent(query)}`);
      if (response.ok) {
        const data = await response.json();
        const formattedResults = (data.results || []).map((r: any) => ({
          _id: r.registrationId,
          name: r.name,
          registrationId: r.registrationId,
          contactInfo: {
            phone: r.phone,
            email: r.email,
          },
        }));
        setSearchResults(formattedResults);
      }
    } catch (err) {
      console.error('Search error:', err);
    } finally {
      setSearching(false);
    }
  };

  const handleSelectPatient = (patient: Patient) => {
    setSelectedPatient(patient);
    setSearchResults([]);
    setPatientSearch('');
    setIsNewPatient(false);
    setNewPatientName('');
    setNewPatientPhone('');
    setNewPatientEmail('');
    setNewRegistrationId(null);
  };

  const generateNewRegistrationId = () => {
    const prefix = 'REG';
    const year = new Date().getFullYear();
    const random = Math.floor(Math.random() * 1000000);
    return `${prefix}-${year}-${String(random).padStart(6, '0')}`;
  };

  const handleCreateNewPatient = async () => {
    if (!newPatientName.trim()) {
      setError('Patient name is required');
      return;
    }

    // Check if a patient with this name already exists
    try {
      const response = await fetch(`http://127.0.0.1:8008/patients/search?q=${encodeURIComponent(newPatientName)}`);
      if (response.ok) {
        const data = await response.json();
        if (data.results && data.results.length > 0) {
          // Patient with this name already exists
          const existingPatient = data.results[0];
          setError(`A patient named "${newPatientName}" already exists with ID ${existingPatient.registrationId}. Please select from search results instead.`);
          return;
        }
      }
    } catch (err) {
      console.warn('Could not check for duplicates:', err);
      // Continue anyway if search fails
    }

    const regId = generateNewRegistrationId();
    setNewRegistrationId(regId);

    const newPatient: Patient = {
      _id: regId,
      name: newPatientName,
      registrationId: regId,
      contactInfo: {
        phone: newPatientPhone,
        email: newPatientEmail,
      },
    };

    setSelectedPatient(newPatient);
    setError(null);
  };

  const isTimeSlotAvailable = (time: string): boolean => {
    return !bookedAppointments.some(
      (apt) => apt.appointmentTime === time && apt.status !== 'cancelled'
    );
  };

  const handleBookAppointment = async () => {
    // Validation
    if (!selectedPatient) {
      setError('Please select or create a patient');
      return;
    }
    if (!selectedDoctor) {
      setError('Please select a doctor');
      return;
    }
    if (!appointmentDate) {
      setError('Please select a date');
      return;
    }
    if (!selectedTime) {
      setError('Please select a time slot');
      return;
    }

    if (!isTimeSlotAvailable(selectedTime)) {
      setError('Selected time slot is no longer available');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const appointmentId = `APT-${Date.now()}`;
      
      // Create appointment with QueuedPatient structure for queue system
      const queuedAppointment = {
        _id: appointmentId,
        appointmentId: appointmentId,
        patientName: selectedPatient.name,
        patientRegistrationId: selectedPatient.registrationId,
        doctorId: selectedDoctor.id,
        doctorName: selectedDoctor.name,
        appointmentDate,
        appointmentTime: selectedTime,
        status: 'booked' as const,
        receptionQueuePosition: undefined,
        opdQueuePosition: undefined,
        doctorQueuePosition: undefined,
        bookedAt: new Date().toISOString(),
        phone: selectedPatient.contactInfo?.phone,
        email: selectedPatient.contactInfo?.email,
      };

      // Try to save to MongoDB first
      try {
        const response = await fetch('http://localhost:8008/appointments', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(queuedAppointment)
        });
        
        if (!response.ok) {
          throw new Error('MongoDB save failed');
        }
        
        console.log('✓ Appointment saved to MongoDB');
      } catch (mongoErr) {
        console.error('MongoDB appointment save failed:', mongoErr);
        alert('Failed to save appointment to server. Please check the backend and try again.');
        setLoading(false);
        return;
      }

      setSuccess(`Appointment booked successfully for ${selectedPatient.name}`);
      
      // Reset form
      setTimeout(() => {
        setSelectedPatient(null);
        setSelectedDoctor(null);
        setAppointmentDate('');
        setSelectedTime('');
        setPatientSearch('');
        setNewPatientName('');
        setNewPatientPhone('');
        setNewPatientEmail('');
        setNewRegistrationId(null);
        setSuccess(null);
        setIsNewPatient(false);
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to book appointment');
    } finally {
      setLoading(false);
    }
  };

  const getAvailableTimeSlots = () => {
    return timeSlots.filter(slot => isTimeSlotAvailable(slot.time));
  };

  const getMinDate = () => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white p-8 ml-16">
      {/* Header */}
      <div className="mb-10">
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-4xl font-light tracking-tight">Appointment Booking</h1>
        </div>
        <div className="w-16 h-1 bg-gradient-to-r from-[#D4A574] to-transparent rounded-full"></div>
      </div>

      {/* Success/Error Messages */}
      {success && (
        <div className="mb-8 bg-green-950/30 border border-green-900/50 rounded-xl p-4 flex items-center gap-3">
          <CheckCircle className="w-5 h-5 text-green-400" />
          <p className="text-green-400 text-sm font-medium">{success}</p>
        </div>
      )}

      {error && (
        <div className="mb-8 bg-red-950/30 border border-red-900/50 rounded-xl p-4 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-400" />
          <p className="text-red-400 text-sm font-medium">{error}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - Patient & Appointment Details */}
        <div className="lg:col-span-2 space-y-8">
          {/* Patient Selection */}
          <div className="bg-[#0f0f0f] border border-[#1a1a1a] rounded-xl p-8">
            <h2 className="text-lg font-medium text-white mb-6 flex items-center gap-2">
              <Users className="w-5 h-5 text-[#D4A574]" />
              Patient Information
            </h2>

            {selectedPatient ? (
              <div className="bg-[#0a0a0a] border border-[#D4A574]/30 rounded-lg p-6 mb-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs text-[#8B8B8B] uppercase tracking-wider mb-1">Selected Patient</p>
                    <h3 className="text-xl font-semibold text-white mb-2">{selectedPatient.name}</h3>
                    <div className="space-y-1 text-sm text-[#8B8B8B]">
                      <p>ID: <span className="text-[#D4A574] font-mono">{selectedPatient.registrationId}</span></p>
                      {selectedPatient.contactInfo?.phone && (
                        <p>Phone: {selectedPatient.contactInfo.phone}</p>
                      )}
                      {selectedPatient.contactInfo?.email && (
                        <p>Email: {selectedPatient.contactInfo.email}</p>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedPatient(null);
                      setIsNewPatient(false);
                      setNewPatientName('');
                    }}
                    className="text-[#8B8B8B] hover:text-[#D4A574] hover:bg-[#1a1a1a] p-2 rounded transition-all"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Existing Patient Search */}
                <div>
                  <label className="block text-xs font-semibold text-[#8B8B8B] uppercase tracking-wider mb-3">
                    Search Existing Patient
                  </label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8B8B8B]" />
                    <Input
                      type="text"
                      placeholder="Search by name or registration ID..."
                      value={patientSearch}
                      onChange={(e) => {
                        setPatientSearch(e.target.value);
                        searchPatients(e.target.value);
                        setIsNewPatient(false);
                      }}
                      className="pl-10 bg-[#0a0a0a] border border-[#1a1a1a] hover:border-[#2a2a2a] focus:border-[#D4A574] text-white text-sm focus:outline-none transition-colors"
                    />
                  </div>

                  {/* Search Results */}
                  {searchResults.length > 0 && (
                    <div className="mt-3 space-y-2 max-h-48 overflow-y-auto">
                      {searchResults.map((patient) => (
                        <button
                          key={patient._id}
                          onClick={() => handleSelectPatient(patient)}
                          className="w-full text-left bg-[#0a0a0a] border border-[#1a1a1a] hover:border-[#D4A574] rounded-lg p-3 transition-all group"
                        >
                          <p className="font-medium text-white group-hover:text-[#D4A574]">{patient.name}</p>
                          <p className="text-xs text-[#8B8B8B]">{patient.registrationId}</p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* New Patient Toggle */}
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-[#1a1a1a]"></div>
                  </div>
                  <div className="relative flex justify-center text-xs">
                    <span className="px-2 bg-[#0f0f0f] text-[#8B8B8B]">OR</span>
                  </div>
                </div>

                {/* New Patient Form */}
                <button
                  onClick={() => setIsNewPatient(!isNewPatient)}
                  className="w-full py-3 bg-[#D4A574]/10 border border-[#D4A574]/30 hover:border-[#D4A574] rounded-lg text-[#D4A574] font-medium transition-all flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Create New Patient
                </button>

                {isNewPatient && (
                  <div className="space-y-3 pt-4 border-t border-[#1a1a1a]">
                    <div>
                      <label className="block text-xs font-semibold text-[#8B8B8B] uppercase tracking-wider mb-2">
                        Patient Name *
                      </label>
                      <Input
                        type="text"
                        placeholder="Enter patient name"
                        value={newPatientName}
                        onChange={(e) => setNewPatientName(e.target.value)}
                        className="bg-[#0a0a0a] border border-[#1a1a1a] focus:border-[#D4A574] text-white text-sm focus:outline-none transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#8B8B8B] uppercase tracking-wider mb-2">
                        Phone Number
                      </label>
                      <Input
                        type="tel"
                        placeholder="Enter phone number"
                        value={newPatientPhone}
                        onChange={(e) => setNewPatientPhone(e.target.value)}
                        className="bg-[#0a0a0a] border border-[#1a1a1a] focus:border-[#D4A574] text-white text-sm focus:outline-none transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#8B8B8B] uppercase tracking-wider mb-2">
                        Email Address
                      </label>
                      <Input
                        type="email"
                        placeholder="Enter email address"
                        value={newPatientEmail}
                        onChange={(e) => setNewPatientEmail(e.target.value)}
                        className="bg-[#0a0a0a] border border-[#1a1a1a] focus:border-[#D4A574] text-white text-sm focus:outline-none transition-colors"
                      />
                    </div>

                    <Button
                      onClick={handleCreateNewPatient}
                      className="w-full bg-[#D4A574] hover:bg-[#C9955E] text-[#0a0a0a] font-semibold"
                    >
                      Create Patient & Generate ID
                    </Button>

                    {newRegistrationId && (
                      <div className="bg-[#D4A574]/10 border border-[#D4A574]/30 rounded-lg p-3">
                        <p className="text-xs text-[#8B8B8B] mb-1">Generated Registration ID</p>
                        <p className="text-sm font-mono text-[#D4A574] font-semibold">{newRegistrationId}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Appointment Details */}
          {selectedPatient && (
            <div className="bg-[#0f0f0f] border border-[#1a1a1a] rounded-xl p-8">
              <h2 className="text-lg font-medium text-white mb-6 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-[#D4A574]" />
                Appointment Details
              </h2>

              <div className="space-y-6">
                {/* Date Selection */}
                <div>
                  <label className="block text-xs font-semibold text-[#8B8B8B] uppercase tracking-wider mb-3">
                    Appointment Date *
                  </label>
                  <Input
                    type="date"
                    value={appointmentDate}
                    onChange={(e) => setAppointmentDate(e.target.value)}
                    min={getMinDate()}
                    className="bg-[#0a0a0a] border border-[#1a1a1a] focus:border-[#D4A574] text-white text-sm focus:outline-none transition-colors"
                  />
                </div>

                {/* Doctor Selection */}
                <div>
                  <label className="block text-xs font-semibold text-[#8B8B8B] uppercase tracking-wider mb-3">
                    Select Doctor *
                  </label>
                  <div className="grid grid-cols-1 gap-2">
                    {doctors.map((doctor) => (
                      <button
                        key={doctor.id}
                        onClick={() => setSelectedDoctor(doctor)}
                        className={`text-left p-4 rounded-lg border-2 transition-all ${
                          selectedDoctor?.id === doctor.id
                            ? 'border-[#D4A574] bg-[#D4A574]/10'
                            : 'border-[#1a1a1a] bg-[#0a0a0a] hover:border-[#2a2a2a]'
                        }`}
                      >
                        <p className="font-medium text-white">{doctor.name}</p>
                        <p className="text-xs text-[#8B8B8B] mt-1">{doctor.specialization}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Time Selection */}
                {appointmentDate && (
                  <div>
                    <label className="block text-xs font-semibold text-[#8B8B8B] uppercase tracking-wider mb-3">
                      Select Time Slot *
                    </label>
                    <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-lg p-4">
                      {getAvailableTimeSlots().length > 0 ? (
                        <div className="grid grid-cols-4 gap-2">
                          {getAvailableTimeSlots().map((slot) => (
                            <button
                              key={slot.time}
                              onClick={() => setSelectedTime(slot.time)}
                              className={`py-2 px-3 rounded-lg border transition-all text-sm font-medium ${
                                selectedTime === slot.time
                                  ? 'bg-[#D4A574] text-[#0a0a0a] border-[#D4A574]'
                                  : 'bg-[#1a1a1a] text-white border-[#2a2a2a] hover:border-[#D4A574]'
                              }`}
                            >
                              {slot.time}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-[#8B8B8B] text-center py-4">No available time slots for this date</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Column - Summary & Booking */}
        <div className="lg:col-span-1">
          <div className="sticky top-8 bg-[#0f0f0f] border border-[#1a1a1a] rounded-xl p-8 h-fit">
            <h2 className="text-lg font-medium text-white mb-6">Booking Summary</h2>

            <div className="space-y-6">
              {/* Patient Summary */}
              <div>
                <p className="text-xs font-semibold text-[#8B8B8B] uppercase tracking-wider mb-2">Patient</p>
                {selectedPatient ? (
                  <div className="bg-[#0a0a0a] rounded-lg p-3 border border-[#1a1a1a]">
                    <p className="font-medium text-white">{selectedPatient.name}</p>
                    <p className="text-xs text-[#D4A574] font-mono mt-1">{selectedPatient.registrationId}</p>
                  </div>
                ) : (
                  <p className="text-xs text-[#5a5a5a]">Not selected</p>
                )}
              </div>

              {/* Doctor Summary */}
              <div>
                <p className="text-xs font-semibold text-[#8B8B8B] uppercase tracking-wider mb-2">Doctor</p>
                {selectedDoctor ? (
                  <div className="bg-[#0a0a0a] rounded-lg p-3 border border-[#1a1a1a]">
                    <p className="font-medium text-white">{selectedDoctor.name}</p>
                    <p className="text-xs text-[#8B8B8B] mt-1">{selectedDoctor.specialization}</p>
                  </div>
                ) : (
                  <p className="text-xs text-[#5a5a5a]">Not selected</p>
                )}
              </div>

              {/* Date & Time Summary */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#8B8B8B] uppercase tracking-wider mb-2">Date</p>
                  {appointmentDate ? (
                    <p className="text-sm font-mono text-white">{new Date(appointmentDate).toLocaleDateString()}</p>
                  ) : (
                    <p className="text-xs text-[#5a5a5a]">Not selected</p>
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#8B8B8B] uppercase tracking-wider mb-2">Time</p>
                  {selectedTime ? (
                    <p className="text-sm font-mono text-[#D4A574]">{selectedTime}</p>
                  ) : (
                    <p className="text-xs text-[#5a5a5a]">Not selected</p>
                  )}
                </div>
              </div>

              {/* Booked Appointments Info */}
              {bookedAppointments.length > 0 && (
                <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg p-3">
                  <p className="text-xs text-[#8B8B8B] font-semibold mb-2">Booked Slots Today: {bookedAppointments.length}</p>
                  <p className="text-xs text-[#8B8B8B]">Available: {getAvailableTimeSlots().length}</p>
                </div>
              )}

              {/* Book Button */}
              <Button
                onClick={handleBookAppointment}
                disabled={!selectedPatient || !selectedDoctor || !appointmentDate || !selectedTime || loading}
                className="w-full bg-[#D4A574] hover:bg-[#C9955E] disabled:opacity-50 disabled:cursor-not-allowed text-[#0a0a0a] font-semibold py-3 transition-all"
              >
                {loading ? 'Booking...' : 'Confirm Appointment'}
              </Button>

              <p className="text-xs text-[#8B8B8B] text-center">
                All fields marked with * are required
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
