import { Stethoscope, FlaskConical, Heart, Droplet } from 'lucide-react';
import { ExpandableCard } from './ExpandableCard';
import { EditableText } from './EditableText';
import { SystemicInvestigationsData, LabTest as LabTestType } from './patient';
import { CardHeader } from './CardHeader';


interface SystemicInvestigationsCardProps {
  data?: SystemicInvestigationsData;
  updateData?: (path: (string | number)[], value: any) => void;
  isEditable?: boolean;
}


const defaultBloodTests: LabTestType[] = [
  { name: 'Hemoglobin', value: '14.2', unit: 'g/dL', normalRange: '12-16', status: 'normal' },
  { name: 'WBC Count', value: '7.5', unit: '×10³/μL', normalRange: '4-11', status: 'normal' },
  { name: 'Platelet Count', value: '250', unit: '×10³/μL', normalRange: '150-400', status: 'normal' },
  { name: 'Blood Sugar (Fasting)', value: '95', unit: 'mg/dL', normalRange: '70-100', status: 'normal' },
  { name: 'HbA1c', value: '5.6', unit: '%', normalRange: '<5.7', status: 'normal' }
];


const defaultLipidProfile: LabTestType[] = [
  { name: 'Total Cholesterol', value: '180', unit: 'mg/dL', normalRange: '<200', status: 'normal' },
  { name: 'LDL', value: '110', unit: 'mg/dL', normalRange: '<130', status: 'normal' },
  { name: 'HDL', value: '55', unit: 'mg/dL', normalRange: '>40', status: 'normal' },
  { name: 'Triglycerides', value: '140', unit: 'mg/dL', normalRange: '<150', status: 'normal' }
];


const defaultRenalFunction: LabTestType[] = [
  { name: 'Creatinine', value: '0.9', unit: 'mg/dL', normalRange: '0.6-1.2', status: 'normal' },
  { name: 'Blood Urea Nitrogen', value: '18', unit: 'mg/dL', normalRange: '7-20', status: 'normal' },
  { name: 'eGFR', value: '95', unit: 'mL/min', normalRange: '>60', status: 'normal' }
];


const defaultLiverFunction: LabTestType[] = [
  { name: 'ALT', value: '28', unit: 'U/L', normalRange: '7-55', status: 'normal' },
  { name: 'AST', value: '32', unit: 'U/L', normalRange: '8-48', status: 'normal' },
  { name: 'Total Bilirubin', value: '0.8', unit: 'mg/dL', normalRange: '0.1-1.2', status: 'normal' }
];


const defaultOtherTests = [
  { name: 'Chest X-Ray', date: '15 Oct 2025', findings: 'Clear lung fields, normal cardiac silhouette', status: 'Normal' },
  { name: 'ECG', date: '18 Oct 2025', findings: 'Normal sinus rhythm, HR 72 bpm', status: 'Normal' },
  { name: 'Blood Pressure', date: '18 Oct 2025', findings: '120/80 mmHg', status: 'Normal' }
];


export function SystemicInvestigationsCard({ data, updateData, isEditable = false }: SystemicInvestigationsCardProps) {
  const bloodTests = data?.bloodTests || defaultBloodTests;
  const lipidProfile = data?.lipidProfile || defaultLipidProfile;
  const renalFunction = data?.renalFunction || defaultRenalFunction;
  const liverFunction = data?.liverFunction || defaultLiverFunction;
  const otherTests = data?.otherTests || defaultOtherTests;


  const setField = (path: (string | number)[], value: any) => {
    if (!updateData) return;
    updateData(['systemicInvestigations', ...path], value);
  };


  const updateBloodTest = (index: number, field: keyof LabTestType, value: string) => {
    try {
      const current = data?.bloodTests || defaultBloodTests;
      const updated = current.map((t, i) => i === index ? ({ ...t, [field]: value }) : t);
      setField(['bloodTests'], updated);
    } catch (e) {
      console.error('Failed to update blood test', e);
    }
  };


  const updateLipidProfile = (index: number, field: keyof LabTestType, value: string) => {
    try {
      const current = data?.lipidProfile || defaultLipidProfile;
      const updated = current.map((t, i) => i === index ? ({ ...t, [field]: value }) : t);
      setField(['lipidProfile'], updated);
    } catch (e) {
      console.error('Failed to update lipid profile', e);
    }
  };


  const updateRenalFunction = (index: number, field: keyof LabTestType, value: string) => {
    try {
      const current = data?.renalFunction || defaultRenalFunction;
      const updated = current.map((t, i) => i === index ? ({ ...t, [field]: value }) : t);
      setField(['renalFunction'], updated);
    } catch (e) {
      console.error('Failed to update renal function', e);
    }
  };


  const updateLiverFunction = (index: number, field: keyof LabTestType, value: string) => {
    try {
      const current = data?.liverFunction || defaultLiverFunction;
      const updated = current.map((t, i) => i === index ? ({ ...t, [field]: value }) : t);
      setField(['liverFunction'], updated);
    } catch (e) {
      console.error('Failed to update liver function', e);
    }
  };


  const getStatusColor = (status: string) => {
    switch (status) {
      case 'normal': return 'text-[#4CAF50]';
      case 'abnormal': return 'text-[#EF4444]';
      case 'borderline': return 'text-[#FFA726]';
      default: return 'text-[#8B8B8B]';
    }
  };


  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'normal': return 'bg-[#4CAF50] bg-opacity-30 text-[#4CAF50]';
      case 'abnormal': return 'bg-[#EF4444] bg-opacity-30 text-[#EF4444]';
      case 'borderline': return 'bg-[#FFA726] bg-opacity-30 text-[#FFA726]';
      default: return 'bg-[#8B8B8B] bg-opacity-30 text-[#8B8B8B]';
    }
  };


  const cardContent = (
    <>
      <CardHeader icon={Stethoscope} title="Systemic Investigations" />
      <div className="space-y-2 flex-1">
        <div className="bg-[#1a1a1a] rounded-lg p-2 border border-[#2a2a2a]">
          <div className="flex items-center justify-between">
            <span className="text-[#8B8B8B] text-xs">Blood Tests</span>
            <span className="text-[#4CAF50] text-xs">Normal</span>
          </div>
        </div>
        <div className="bg-[#1a1a1a] rounded-lg p-2 border border-[#2a2a2a]">
          <div className="flex items-center justify-between">
            <span className="text-[#8B8B8B] text-xs">Lipid Profile</span>
            <span className="text-[#4CAF50] text-xs">Normal</span>
          </div>
        </div>
        <div className="bg-[#1a1a1a] rounded-lg p-2 border border-[#2a2a2a]">
          <div className="flex items-center justify-between">
            <span className="text-[#8B8B8B] text-xs">Other Tests</span>
            <span className="text-white text-xs">{otherTests.length}</span>
          </div>
        </div>
      </div>
    </>
  );


  const expandedContent = (
    <div className="space-y-6">
      {/* Blood Tests Section */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Droplet className="w-4 h-4 text-[#D4A574]" />
          <h4 className="text-[#D4A574]">Complete Blood Count & Glucose</h4>
        </div>
       
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg overflow-hidden">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[#D4A574] bg-opacity-20">
                <th className="text-left p-2 text-[#8B8B8B] border-r border-[#2a2a2a]">Test</th>
                <th className="text-center p-2 text-[#8B8B8B] border-r border-[#2a2a2a]">Value</th>
                <th className="text-center p-2 text-[#8B8B8B] border-r border-[#2a2a2a]">Unit</th>
                <th className="text-center p-2 text-[#8B8B8B] border-r border-[#2a2a2a]">Normal Range</th>
                <th className="text-center p-2 text-[#8B8B8B]">Status</th>
              </tr>
            </thead>
            <tbody>
              {bloodTests.map((test, index) => (
                <tr key={index} className={index % 2 === 0 ? 'bg-[#121212]' : 'bg-[#1a1a1a]'}>
                  <td className="p-2 text-white border-r border-[#2a2a2a]">{test.name}</td>
                  <td className="p-2 text-center border-r border-[#2a2a2a]" onClick={(e) => e.stopPropagation()}>
                      <EditableText
                        value={String(test.value ?? '')}
                        onSave={(val) => { try { updateBloodTest(index, 'value', val); } catch (e) { console.error('Failed onSave blood test', e); } }}
                        className="text-white text-center"
                        isEditable={isEditable}
                        evalField={test.name}
                      />
                  </td>
                  <td className="p-2 text-center text-[#8B8B8B] border-r border-[#2a2a2a]">{test.unit}</td>
                  <td className="p-2 text-center text-[#8B8B8B] border-r border-[#2a2a2a]">{test.normalRange}</td>
                  <td className="p-2 text-center">
                    <span className={`px-2 py-0.5 rounded ${getStatusBadgeColor(test.status ?? 'normal')}`}>
                      {(test.status ?? 'normal').charAt(0).toUpperCase() + (test.status ?? 'normal').slice(1)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>


      {/* Lipid Profile Section */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <FlaskConical className="w-4 h-4 text-[#D4A574]" />
          <h4 className="text-[#D4A574]">Lipid Profile</h4>
        </div>
       
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg overflow-hidden">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[#D4A574] bg-opacity-20">
                <th className="text-left p-2 text-[#8B8B8B] border-r border-[#2a2a2a]">Test</th>
                <th className="text-center p-2 text-[#8B8B8B] border-r border-[#2a2a2a]">Value</th>
                <th className="text-center p-2 text-[#8B8B8B] border-r border-[#2a2a2a]">Unit</th>
                <th className="text-center p-2 text-[#8B8B8B] border-r border-[#2a2a2a]">Normal Range</th>
                <th className="text-center p-2 text-[#8B8B8B]">Status</th>
              </tr>
            </thead>
            <tbody>
              {lipidProfile.map((test, index) => (
                <tr key={index} className={index % 2 === 0 ? 'bg-[#121212]' : 'bg-[#1a1a1a]'}>
                  <td className="p-2 text-white border-r border-[#2a2a2a]">{test.name}</td>
                  <td className="p-2 text-center border-r border-[#2a2a2a]" onClick={(e) => e.stopPropagation()}>
                    <EditableText
                      value={String(test.value ?? '')}
                      onSave={(val) => { try { updateLipidProfile(index, 'value', val); } catch (e) { console.error('Failed onSave lipid profile', e); } }}
                      className="text-white text-center"
                      isEditable={isEditable}
                      evalField={test.name}
                    />
                  </td>
                  <td className="p-2 text-center text-[#8B8B8B] border-r border-[#2a2a2a]">{test.unit}</td>
                  <td className="p-2 text-center text-[#8B8B8B] border-r border-[#2a2a2a]">{test.normalRange}</td>
                  <td className="p-2 text-center">
                    <span className={`px-2 py-0.5 rounded ${getStatusBadgeColor(test.status ?? 'normal')}`}>
                      {(test.status ?? 'normal').charAt(0).toUpperCase() + (test.status ?? 'normal').slice(1)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>


      {/* Renal Function Section */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <FlaskConical className="w-4 h-4 text-[#D4A574]" />
          <h4 className="text-[#D4A574]">Renal Function Tests</h4>
        </div>
       
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg overflow-hidden">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[#D4A574] bg-opacity-20">
                <th className="text-left p-2 text-[#8B8B8B] border-r border-[#2a2a2a]">Test</th>
                <th className="text-center p-2 text-[#8B8B8B] border-r border-[#2a2a2a]">Value</th>
                <th className="text-center p-2 text-[#8B8B8B] border-r border-[#2a2a2a]">Unit</th>
                <th className="text-center p-2 text-[#8B8B8B] border-r border-[#2a2a2a]">Normal Range</th>
                <th className="text-center p-2 text-[#8B8B8B]">Status</th>
              </tr>
            </thead>
            <tbody>
              {renalFunction.map((test, index) => (
                <tr key={index} className={index % 2 === 0 ? 'bg-[#121212]' : 'bg-[#1a1a1a]'}>
                  <td className="p-2 text-white border-r border-[#2a2a2a]">{test.name}</td>
                  <td className="p-2 text-center border-r border-[#2a2a2a]" onClick={(e) => e.stopPropagation()}>
                    <EditableText
                      value={String(test.value ?? '')}
                      onSave={(val) => { try { updateRenalFunction(index, 'value', val); } catch (e) { console.error('Failed onSave renal function', e); } }}
                      className="text-white text-center"
                      isEditable={isEditable}
                      evalField={test.name}
                    />
                  </td>
                  <td className="p-2 text-center text-[#8B8B8B] border-r border-[#2a2a2a]">{test.unit}</td>
                  <td className="p-2 text-center text-[#8B8B8B] border-r border-[#2a2a2a]">{test.normalRange}</td>
                  <td className="p-2 text-center">
                    <span className={`px-2 py-0.5 rounded ${getStatusBadgeColor(test.status ?? 'normal')}`}>
                      {(test.status ?? 'normal').charAt(0).toUpperCase() + (test.status ?? 'normal').slice(1)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>


      {/* Liver Function Section */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <FlaskConical className="w-4 h-4 text-[#D4A574]" />
          <h4 className="text-[#D4A574]">Liver Function Tests</h4>
        </div>
       
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg overflow-hidden">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[#D4A574] bg-opacity-20">
                <th className="text-left p-2 text-[#8B8B8B] border-r border-[#2a2a2a]">Test</th>
                <th className="text-center p-2 text-[#8B8B8B] border-r border-[#2a2a2a]">Value</th>
                <th className="text-center p-2 text-[#8B8B8B] border-r border-[#2a2a2a]">Unit</th>
                <th className="text-center p-2 text-[#8B8B8B] border-r border-[#2a2a2a]">Normal Range</th>
                <th className="text-center p-2 text-[#8B8B8B]">Status</th>
              </tr>
            </thead>
            <tbody>
              {liverFunction.map((test, index) => (
                <tr key={index} className={index % 2 === 0 ? 'bg-[#121212]' : 'bg-[#1a1a1a]'}>
                  <td className="p-2 text-white border-r border-[#2a2a2a]">{test.name}</td>
                  <td className="p-2 text-center border-r border-[#2a2a2a]" onClick={(e) => e.stopPropagation()}>
                    <EditableText
                      value={String(test.value ?? '')}
                      onSave={(val) => { try { updateLiverFunction(index, 'value', val); } catch (e) { console.error('Failed onSave liver function', e); } }}
                      className="text-white text-center"
                      isEditable={isEditable}
                      evalField={test.name}
                    />
                  </td>
                  <td className="p-2 text-center text-[#8B8B8B] border-r border-[#2a2a2a]">{test.unit}</td>
                  <td className="p-2 text-center text-[#8B8B8B] border-r border-[#2a2a2a]">{test.normalRange}</td>
                  <td className="p-2 text-center">
                    <span className={`px-2 py-0.5 rounded ${getStatusBadgeColor(test.status ?? 'normal')}`}>
                      {(test.status ?? 'normal').charAt(0).toUpperCase() + (test.status ?? 'normal').slice(1)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>


      {/* Other Tests Section */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Heart className="w-4 h-4 text-[#D4A574]" />
          <h4 className="text-[#D4A574]">Other Clinical Tests</h4>
        </div>
       
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg overflow-hidden">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[#D4A574] bg-opacity-20">
                <th className="text-left p-2 text-[#8B8B8B] border-r border-[#2a2a2a]">Investigation</th>
                <th className="text-center p-2 text-[#8B8B8B] border-r border-[#2a2a2a]">Date</th>
                <th className="text-center p-2 text-[#8B8B8B] border-r border-[#2a2a2a]">Findings</th>
                <th className="text-center p-2 text-[#8B8B8B]">Status</th>
              </tr>
            </thead>
            <tbody>
              {otherTests.map((test, index) => (
                <tr key={index} className={index % 2 === 0 ? 'bg-[#121212]' : 'bg-[#1a1a1a]'}>
                  <td className="p-2 text-white border-r border-[#2a2a2a]" onClick={(e) => e.stopPropagation()}>
                    <EditableText
                      value={String(test.name ?? '')}
                      onSave={(val) => {
                        try {
                          const current = data?.otherTests || defaultOtherTests;
                          const updated = current.map((t, i) => i === index ? ({ ...t, name: val }) : t);
                          setField(['otherTests'], updated);
                        } catch (e) {
                          console.error('Failed to update otherTests.name', e);
                        }
                      }}
                      className="text-white"
                      isEditable={isEditable}
                    />
                  </td>
                  <td className="p-2 text-center border-r border-[#2a2a2a]" onClick={(e) => e.stopPropagation()}>
                    <EditableText
                      value={String(test.date ?? '')}
                      onSave={(val) => {
                        try {
                          const current = data?.otherTests || defaultOtherTests;
                          const updated = current.map((t, i) => i === index ? ({ ...t, date: val }) : t);
                          setField(['otherTests'], updated);
                        } catch (e) {
                          console.error('Failed to update otherTests.date', e);
                        }
                      }}
                      className="text-white text-center"
                      isEditable={isEditable}
                    />
                  </td>
                  <td className="p-2 text-center border-r border-[#2a2a2a]" onClick={(e) => e.stopPropagation()}>
                    <EditableText
                      value={String(test.findings ?? '')}
                      onSave={(val) => {
                        try {
                          const current = data?.otherTests || defaultOtherTests;
                          const updated = current.map((t, i) => i === index ? ({ ...t, findings: val }) : t);
                          setField(['otherTests'], updated);
                        } catch (e) {
                          console.error('Failed to update otherTests.findings', e);
                        }
                      }}
                      className="text-white text-center"
                      isEditable={isEditable}
                    />
                  </td>
                  <td className="p-2 text-center">
                    <span className="px-2 py-0.5 rounded bg-[#4CAF50] bg-opacity-30 text-[#4CAF50]">
                      {test.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>


      {/* Clinical Notes */}
      <div className="bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg p-4">
        <h5 className="text-[#8B8B8B] text-xs mb-2">Clinical Notes</h5>
        <div className="space-y-1 text-xs">
          <p className="text-white">• All systemic investigations within normal limits</p>
          <p className="text-white">• No contraindications for ophthalmic procedures noted</p>
          <p className="text-white">• Continue regular monitoring as per clinical protocol</p>
          <p className="text-[#8B8B8B] mt-2">Patient cleared for planned ophthalmic interventions</p>
        </div>
      </div>
    </div>
  );


  return (
    <ExpandableCard title="Systemic Investigations" expandedContent={expandedContent}>
      {cardContent}
    </ExpandableCard>
  );
}

