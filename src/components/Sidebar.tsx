import { Home, Layers, BarChart3, Settings, User, Bell, Map, Database, Users, Calendar, Eye, Stethoscope, History } from 'lucide-react';

interface SidebarProps {
  currentView: 'dashboard' | 'analytics' | 'billing' | 'login' | 'documents' | 'notifications' | 'settings' | 'patients' | 'appointments' | 'appointment-queue' | 'reception-queue' | 'opd-queue' | 'doctor-queue' | 'patient-history' | 'data-repair';
  onViewChange: (view: 'dashboard' | 'analytics' | 'billing' | 'login' | 'documents' | 'notifications' | 'settings' | 'patients' | 'appointments' | 'appointment-queue' | 'reception-queue' | 'opd-queue' | 'doctor-queue' | 'patient-history' | 'data-repair') => void;
  userRole?: string;
}

export function Sidebar({ currentView, onViewChange, userRole }: SidebarProps) {
  // Show only relevant queues based on user role
  const showReceptionQueue = userRole === 'receptionist' || userRole === 'reception';
  const showOpdQueue = userRole === 'opd';
  const showDoctorQueue = userRole === 'doctor';
  const showAllQueues = !userRole || userRole === 'admin' || userRole === 'patient';
  // Hide Fix Appointment for OPD and Doctor
  const showAppointments = userRole !== 'opd' && userRole !== 'doctor';

  return (
    <div className="fixed left-0 top-0 h-full w-16 bg-[#0a0a0a] border-r border-[#2a2a2a] flex flex-col items-center py-4 z-50">
      {/* Logo */}
      <div className="w-10 h-10 rounded-full bg-[#D4A574] mb-8 flex items-center justify-center">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <text x="12" y="17" textAnchor="middle" fill="#0a0a0a" fontSize="16" fontWeight="bold" fontFamily="Arial, sans-serif">m</text>
        </svg>
      </div>

      {/* Navigation Icons */}
      <nav className="flex flex-col gap-6 flex-1">
        <button 
          onClick={() => onViewChange('login')}
          className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
            currentView === 'login' 
              ? 'bg-[#D4A574] text-[#0a0a0a]' 
              : 'text-[#8B8B8B] hover:bg-[#1a1a1a] hover:text-[#D4A574]'
          }`}
        >
          <User className="w-5 h-5" />
        </button>
        <button 
          onClick={() => onViewChange('dashboard')}
          className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
            currentView === 'dashboard' 
              ? 'bg-[#D4A574] text-[#0a0a0a]' 
              : 'text-[#8B8B8B] hover:bg-[#1a1a1a] hover:text-[#D4A574]'
          }`}
        >
          <Home className="w-5 h-5" />
        </button>
        <button 
          onClick={() => onViewChange('analytics')}
          className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
            currentView === 'analytics' 
              ? 'bg-[#D4A574] text-[#0a0a0a]' 
              : 'text-[#8B8B8B] hover:bg-[#1a1a1a] hover:text-[#D4A574]'
          }`}
        >
          <BarChart3 className="w-5 h-5" />
        </button>
        <button 
          onClick={() => onViewChange('billing')}
          className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
            currentView === 'billing' 
              ? 'bg-[#D4A574] text-[#0a0a0a]' 
              : 'text-[#8B8B8B] hover:bg-[#1a1a1a] hover:text-[#D4A574]'
          }`}
        >
          <Database className="w-5 h-5" />
        </button>
        <button 
          onClick={() => onViewChange('documents')}
          className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
            currentView === 'documents' 
              ? 'bg-[#D4A574] text-[#0a0a0a]' 
              : 'text-[#8B8B8B] hover:bg-[#1a1a1a] hover:text-[#D4A574]'
          }`}
        >
          <Layers className="w-5 h-5" />
        </button>
        <button 
          onClick={() => onViewChange('notifications')}
          className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
            currentView === 'notifications' 
              ? 'bg-[#D4A574] text-[#0a0a0a]' 
              : 'text-[#8B8B8B] hover:bg-[#1a1a1a] hover:text-[#D4A574]'
          }`}
        >
          <Bell className="w-5 h-5" />
        </button>
        <button 
          onClick={() => onViewChange('patients')}
          className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
            currentView === 'patients' 
              ? 'bg-[#D4A574] text-[#0a0a0a]' 
              : 'text-[#8B8B8B] hover:bg-[#1a1a1a] hover:text-[#D4A574]'
          }`}
        >
          <Users className="w-5 h-5" />
        </button>
        {showAppointments && (
        <button 
          onClick={() => onViewChange('appointments')}
          className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
            currentView === 'appointments' 
              ? 'bg-[#D4A574] text-[#0a0a0a]' 
              : 'text-[#8B8B8B] hover:bg-[#1a1a1a] hover:text-[#D4A574]'
          }`}
        >
          <Calendar className="w-5 h-5" />
        </button>
        )}
        <button 
          onClick={() => onViewChange('appointment-queue')}
          className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
            currentView === 'appointment-queue' 
              ? 'bg-[#D4A574] text-[#0a0a0a]' 
              : 'text-[#8B8B8B] hover:bg-[#1a1a1a] hover:text-[#D4A574]'
          }`}
          title="Appointment Queue"
        >
          <Layers className="w-5 h-5" />
        </button>
        {(showReceptionQueue || showAllQueues) && (
        <button 
          onClick={() => onViewChange('reception-queue')}
          className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
            currentView === 'reception-queue' 
              ? 'bg-[#D4A574] text-[#0a0a0a]' 
              : 'text-[#8B8B8B] hover:bg-[#1a1a1a] hover:text-[#D4A574]'
          }`}
          title="Reception Queue"
        >
          <User className="w-5 h-5" />
        </button>
        )}
        {(showOpdQueue || showAllQueues) && (
        <button 
          onClick={() => onViewChange('opd-queue')}
          className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
            currentView === 'opd-queue' 
              ? 'bg-[#D4A574] text-[#0a0a0a]' 
              : 'text-[#8B8B8B] hover:bg-[#1a1a1a] hover:text-[#D4A574]'
          }`}
          title="OPD Queue"
        >
          <Eye className="w-5 h-5" />
        </button>
        )}
        {(showDoctorQueue || showAllQueues) && (
        <button 
          onClick={() => onViewChange('doctor-queue')}
          className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
            currentView === 'doctor-queue' 
              ? 'bg-[#D4A574] text-[#0a0a0a]' 
              : 'text-[#8B8B8B] hover:bg-[#1a1a1a] hover:text-[#D4A574]'
          }`}
          title="Doctor Queue"
        >
          <Stethoscope className="w-5 h-5" />
        </button>
        )}
      </nav>

      {/* Bottom Icons */}
      <div className="flex flex-col gap-4">
        <button 
          onClick={() => onViewChange('patient-history')}
          className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
            currentView === 'patient-history' 
              ? 'bg-[#D4A574] text-[#0a0a0a]' 
              : 'text-[#8B8B8B] hover:bg-[#1a1a1a] hover:text-[#D4A574]'
          }`}
          title="Patient History"
        >
          <History className="w-5 h-5" />
        </button>
        <button 
          onClick={() => onViewChange('data-repair')}
          className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
            currentView === 'data-repair' 
              ? 'bg-[#D4A574] text-[#0a0a0a]' 
              : 'text-[#8B8B8B] hover:bg-[#1a1a1a] hover:text-[#D4A574]'
          }`}
          title="Data Repair"
        >
          <Database className="w-5 h-5" />
        </button>
        <button 
          onClick={() => onViewChange('settings')}
          className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
            currentView === 'settings' 
              ? 'bg-[#D4A574] text-[#0a0a0a]' 
              : 'text-[#8B8B8B] hover:bg-[#1a1a1a] hover:text-[#D4A574]'
          }`}
        >
          <Settings className="w-5 h-5" />
        </button>
        <button 
          onClick={() => onViewChange('login')}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
            currentView === 'login' 
              ? 'bg-[#D4A574] shadow-lg shadow-[#D4A574]/50' 
              : 'bg-[#D4A574] hover:shadow-lg hover:shadow-[#D4A574]/30'
          }`}
        >
          <User className="w-5 h-5 text-[#0a0a0a]" />
        </button>
      </div>
    </div>
  );
}