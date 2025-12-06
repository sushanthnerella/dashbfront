import { useRef } from 'react';
import { EditableText } from './EditableText';
import { ExpandableCard } from './ExpandableCard';
import { User, IdCard, Calendar, Users, Phone, MapPin, Mail, AlertCircle, Camera, Image as ImageIcon } from 'lucide-react';
import { CardHeader } from './CardHeader';
import { PatientDetail } from './patient';

interface PatientDetailsCardProps {
  data: PatientDetail;
  updateData: (path: (string | number)[], value: any) => void;
  isEditable: boolean;
  displaySource?: 'recent' | string;
}

export function PatientDetailsCard({ data: patientData, updateData, isEditable, displaySource }: PatientDetailsCardProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const updatePatientField = (field: keyof PatientDetail, value: string) => {
    updateData(['patientDetails', field], value);
  };

  const basicDetails = [
    { icon: User, label: 'Patient Name', value: patientData.name, key: 'name' as keyof PatientDetail },
    { icon: IdCard, label: 'Registration ID', value: patientData.registrationId, key: 'registrationId' as keyof PatientDetail },
    { icon: Calendar, label: 'Age', value: patientData.age, key: 'age' as keyof PatientDetail },
    { icon: Users, label: 'Sex', value: patientData.sex, key: 'sex' as keyof PatientDetail }
  ];

  const cardContent = (
    <>
      <CardHeader icon={User} title="Patient Details" subtitle="EMR System Integration" />

      <div className="space-y-2 flex-1">
        {basicDetails.slice(0, 2).map((detail) => (
          <div 
            key={detail.key as string} 
            className="bg-[#1a1a1a] rounded-lg p-2 border border-[#2a2a2a]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="text-[#8B8B8B] text-xs">{detail.label}</span>
              <div className="ml-4 flex-shrink-0 w-44">
                <EditableText
                  value={detail.value}
                  onSave={(value) => updatePatientField(detail.key, value)}
                  className="text-white text-xs text-right"
                  isEditable={isEditable}
                  placeholder={`Enter ${detail.label.toLowerCase()}`}
                  disableEval={true}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );

  const expandedContent = (
    <div className="grid grid-cols-2 gap-6">
      <div>
        <h4 className="text-[#D4A574] mb-4">Basic Information</h4>
        <div className="space-y-3">
          {basicDetails.map((detail) => (
            <div key={detail.key as string} className="bg-[#1a1a1a] rounded-lg p-4 border border-[#2a2a2a]">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] flex items-center justify-center">
                  <detail.icon className="w-4 h-4 text-[#D4A574]" />
                </div>
                <div className="flex-1">
                  <p className="text-[#8B8B8B] text-xs mb-1">{detail.label}</p>
                  <EditableText
                    value={detail.value}
                    onSave={(value) => updatePatientField(detail.key, value)}
                    className="text-white text-xs"
                    isEditable={isEditable}
                    disableEval={true}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Profile Picture Buttons (kept minimal) */}
        <div className="bg-[#1a1a1a] rounded-lg p-4 border border-[#2a2a2a]">
          <p className="text-[#8B8B8B] text-xs mb-2">Profile Picture</p>
          <div className="flex gap-2">
              <button
              disabled={!isEditable}
              onClick={() => cameraInputRef.current?.click()}
              className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-[#D4A574] text-[#0a0a0a] rounded-lg hover:bg-[#C9955E] transition-colors text-xs font-semibold disabled:bg-gray-500 disabled:cursor-not-allowed"
            >
              <Camera className="w-4 h-4" /> Take Pic
            </button>
            <button
              disabled={!isEditable}
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-[#1a1a1a] text-white border border-[#2a2a2a] rounded-lg hover:bg-[#2a2a2a] transition-colors text-xs font-semibold"
            >
              <ImageIcon className="w-4 h-4" /> Select Files
            </button>
          </div>
          <input
            type="file"
            accept="image/*"
            capture="user"
            ref={cameraInputRef}
            style={{ display: 'none' }}
          />
          <input
            type="file"
            accept="image/*"
            ref={fileInputRef}
            style={{ display: 'none' }}
          />
          {patientData.profilePic && (
            <div className="mt-4 flex justify-center">
              <img src={patientData.profilePic} alt="Profile Preview" className="w-24 h-24 object-cover rounded-full border border-[#2a2a2a]" />
            </div>
          )}
        </div>

        {/* Set Password Field - important for receptionist to create patient credentials */}
        <div className="bg-[#1a1a1a] rounded-lg p-4 border border-[#2a2a2a] mt-4">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] flex items-center justify-center">
              <User className="w-4 h-4 text-[#D4A574]" />
            </div>
            <div className="flex-1">
              <p className="text-[#8B8B8B] text-xs mb-1">Set Password</p>
              <EditableText
                value={patientData.password}
                onSave={(value) => updatePatientField('password', value)}
                className="text-white text-xs"
                isEditable={isEditable}
                type="password"
                placeholder="Enter a password for patient login"
                disableEval={true}
              />
            </div>
          </div>
        </div>
      </div>

      <div>
        <h4 className="text-[#D4A574] mb-4">Contact Information</h4>
        <div className="space-y-3">
          <div className="bg-[#1a1a1a] rounded-lg p-4 border border-[#2a2a2a]">
            <div className="flex items-start gap-3">
              <Phone className="w-4 h-4 text-[#D4A574] mt-1" />
              <div className="flex-1">
                <p className="text-[#8B8B8B] text-xs mb-1">Phone</p>
                <EditableText 
                  value={patientData.phone} 
                  onSave={(v) => updatePatientField('phone', v)} 
                  className="text-white text-xs"
                  isEditable={isEditable}
                  disableEval={true}
                />
              </div>
            </div>
          </div>
          <div className="bg-[#1a1a1a] rounded-lg p-4 border border-[#2a2a2a]">
            <div className="flex items-start gap-3">
              <Mail className="w-4 h-4 text-[#D4A574] mt-1" />
              <div className="flex-1">
                <p className="text-[#8B8B8B] text-xs mb-1">Email</p>
                <EditableText 
                  value={patientData.email} 
                  onSave={(v) => updatePatientField('email', v)} 
                  className="text-white text-xs"
                  isEditable={isEditable}
                  disableEval={true}
                />
              </div>
            </div>
          </div>
          <div className="bg-[#1a1a1a] rounded-lg p-4 border border-[#2a2a2a]">
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-[#D4A574] mt-1" />
              <div className="flex-1">
                <p className="text-[#8B8B8B] text-xs mb-1">Address</p>
                <EditableText 
                  value={patientData.address} 
                  onSave={(v) => updatePatientField('address', v)} 
                  className="text-white text-xs"
                  isEditable={isEditable}
                  disableEval={true}
                />
              </div>
            </div>
          </div>
        </div>

        <h4 className="text-[#D4A574] mb-4 mt-6">Medical Information</h4>
        <div className="space-y-3">
          <div className="bg-[#1a1a1a] rounded-lg p-4 border border-[#2a2a2a]">
            <p className="text-[#8B8B8B] text-xs mb-1">Blood Type</p>
            <EditableText 
              value={patientData.bloodType} 
              onSave={(v) => updatePatientField('bloodType', v)} 
              className="text-white text-xs"
              isEditable={isEditable}
              disableEval={true}
            />
          </div>
          <div className="bg-[#1a1a1a] rounded-lg p-4 border border-[#2a2a2a]">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-[#FFA726] mt-0.5" />
              <div className="flex-1">
                <p className="text-[#8B8B8B] text-xs mb-1">Allergies</p>
                <EditableText 
                  value={patientData.allergies} 
                  onSave={(v) => updatePatientField('allergies', v)} 
                  className="text-white text-xs"
                  isEditable={isEditable}
                  disableEval={true}
                />
              </div>
            </div>
          </div>
          <div className="bg-[#1a1a1a] rounded-lg p-4 border border-[#2a2a2a]">
            <p className="text-[#8B8B8B] text-xs mb-1">Emergency Contact</p>
            <EditableText 
              value={patientData.emergencyContact} 
              onSave={(v) => updatePatientField('emergencyContact', v)} 
              className="text-white text-xs"
              isEditable={isEditable}
              disableEval={true}
            />
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <ExpandableCard title="Patient Details" expandedContent={expandedContent}>
      {cardContent}
    </ExpandableCard>
  );
}