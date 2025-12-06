import { Activity, AlertTriangle, Scissors, Plus, X } from 'lucide-react';
import { CardHeader } from './CardHeader';
import { ExpandableCard } from './ExpandableCard';
import { EditableText } from './EditableText';
import { MedicalHistory, MedicalHistoryItem, SurgicalHistoryItem } from './patient';

interface AppointmentsCardProps {
  data: MedicalHistory;
  updateData: (path: (string | number)[], value: any) => void;
  isEditable: boolean;
}

export function AppointmentsCard({ data, updateData, isEditable }: AppointmentsCardProps) {
  const { medical, surgical, familyHistory, socialHistory } = data;

  const updateField = (path: (string | number)[], value: any) => {
    updateData(['medicalHistory', ...path], value);
  };

  const addItem = (type: 'medical' | 'surgical') => {
    const newItem = type === 'medical' 
      ? { id: Date.now().toString(), condition: '', year: '', status: 'Active' }
      : { id: Date.now().toString(), procedure: '', year: '', type: 'Elective' };
    updateField([type], [...(type === 'medical' ? medical : surgical), newItem]);
  };

  const removeItem = (type: 'medical' | 'surgical', id: string) => {
    const currentList = type === 'medical' ? medical : surgical;
    if (currentList.length > 0) {
      updateField([type], currentList.filter(item => item.id !== id));
    }
  };

  const updateItem = (type: 'medical' | 'surgical', id: string, field: keyof MedicalHistoryItem | keyof SurgicalHistoryItem, value: string) => {
    const currentList = type === 'medical' ? medical : surgical;
    const index = currentList.findIndex(item => item.id === id);
    if (index !== -1) {
      updateField([type, index, field], value);
    }
  };

  const updateSocialHistory = (field: keyof typeof socialHistory, value: string) => {
    updateField(['socialHistory', field], value);
  };

  const updateFamilyHistory = (value: string) => {
    updateField(['familyHistory'], value);
  };

  const cardContent = (
    <>
      <CardHeader icon={Activity} title="Medical & Surgical History" />
      <div className="space-y-2 flex-1">
        <div className="bg-[#1a1a1a] rounded-lg p-2 border border-[#2a2a2a]">
          <div className="flex items-center justify-between">
            <span className="text-[#8B8B8B] text-xs">Medical</span>
            <span className="text-white text-xs">{medical.length} conditions</span>
          </div>
        </div>
        <div className="bg-[#1a1a1a] rounded-lg p-2 border border-[#2a2a2a]">
          <div className="flex items-center justify-between">
            <span className="text-[#8B8B8B] text-xs">Surgical</span>
            <span className="text-white text-xs">{surgical.length} procedures</span>
          </div>
        </div>
      </div>
    </>
  );

  const expandedContent = (
    <div className="space-y-6">
      <div>
        <div className="flex items-center justify-between mb-4">
          <h4 className="text-[#D4A574] flex items-center gap-2">
            <Activity className="w-4 h-4" />
            Medical History
          </h4>
          {isEditable && (
            <button onClick={() => addItem('medical')} className="flex items-center gap-1 text-[#D4A574] hover:text-[#C9955E] text-xs transition-colors">
              <Plus className="w-3 h-3" /> Add
            </button>
          )}
        </div>
        <div className="space-y-3">
          {medical.map((item) => (
            <div key={item.id} className="bg-[#1a1a1a] rounded-lg p-4 border border-[#2a2a2a] overflow-hidden">
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] flex items-center justify-center flex-shrink-0">
                    <Activity className="w-4 h-4 text-[#D4A574]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <EditableText
                      value={item.condition}
                      onSave={(v) => updateItem('medical', item.id, 'condition', v)}
                      isEditable={isEditable}
                      className="text-white mb-1 text-left truncate"
                      placeholder="Condition"
                    />
                    <div className="flex items-center gap-1">
                      <span className="text-[#8B8B8B] text-xs">Diagnosed:</span>
                      <EditableText
                        value={item.year}
                        onSave={(v) => updateItem('medical', item.id, 'year', v)}
                        isEditable={isEditable}
                        className="text-[#8B8B8B] text-xs text-left whitespace-nowrap"
                        placeholder="Year"
                      />
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <span className="text-[#4CAF50] text-xs flex items-center gap-1">
                    <div className="w-1.5 h-1.5 rounded-full bg-[#4CAF50]"></div>
                    <EditableText value={item.status} onSave={(v) => updateItem('medical', item.id, 'status', v)} isEditable={isEditable} className="text-[#4CAF50] text-xs" />
                  </span>
                  {isEditable && (
                    <button onClick={() => removeItem('medical', item.id)} className="p-1 text-[#8B8B8B] hover:text-[#F44336] transition-colors">
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-4">
          <h4 className="text-[#D4A574] flex items-center gap-2">
            <Scissors className="w-4 h-4" />
            Surgical History
          </h4>
          {isEditable && (
            <button onClick={() => addItem('surgical')} className="flex items-center gap-1 text-[#D4A574] hover:text-[#C9955E] text-xs transition-colors">
              <Plus className="w-3 h-3" /> Add
            </button>
          )}
        </div>
        <div className="space-y-3">
          {surgical.map((item) => (
            <div key={item.id} className="bg-[#1a1a1a] rounded-lg p-4 border border-[#2a2a2a] overflow-hidden">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] flex items-center justify-center">
                    <Scissors className="w-4 h-4 text-[#D4A574]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <EditableText
                      value={item.procedure}
                      onSave={(v) => updateItem('surgical', item.id, 'procedure', v)}
                      isEditable={isEditable}
                      className="text-white mb-1 text-left truncate"
                      placeholder="Procedure"
                    />
                    <div className="flex items-center gap-4 text-xs">
                      <div className="flex items-center gap-1">
                        <span className="text-[#8B8B8B]">Year:</span>
                        <EditableText value={item.year} onSave={(v) => updateItem('surgical', item.id, 'year', v)} isEditable={isEditable} className="text-white text-xs text-left whitespace-nowrap" />
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-[#8B8B8B]">Type:</span>
                        <EditableText value={item.type} onSave={(v) => updateItem('surgical', item.id, 'type', v)} isEditable={isEditable} className="text-white text-xs text-left whitespace-nowrap" />
                      </div>
                    </div>
                  </div>
                </div>
                {isEditable && (
                  <div className="flex-shrink-0">
                    <button onClick={() => removeItem('surgical', item.id)} className="p-1 text-[#8B8B8B] hover:text-[#F44336] transition-colors">
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-[#1a1a1a] rounded-lg p-4 border border-[#FFA726] min-h-[56px]">
        <div className="flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-[#FFA726] mt-0.5" />
          <div className="flex-1">
            <p className="text-[#FFA726] mb-1">Family History</p>
            <EditableText
              value={familyHistory}
              onSave={updateFamilyHistory}
              isEditable={isEditable}
              className="text-[#8B8B8B] text-xs text-left truncate"
            />
          </div>
        </div>
      </div>

      <div className="bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg p-4">
        <p className="text-[#8B8B8B] text-xs mb-2">Social History</p>
        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[#8B8B8B]">Smoking</span>
            <EditableText
              value={socialHistory.smoking}
              onSave={(v) => updateSocialHistory('smoking', v)}
              isEditable={isEditable}
              className="text-white text-right"
            />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#8B8B8B]">Alcohol</span>
            <EditableText
              value={socialHistory.alcohol}
              onSave={(v) => updateSocialHistory('alcohol', v)}
              isEditable={isEditable}
              className="text-white text-right"
            />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#8B8B8B]">Exercise</span>
            <EditableText
              value={socialHistory.exercise}
              onSave={(v) => updateSocialHistory('exercise', v)}
              isEditable={isEditable}
              className="text-white text-right"
            />
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <ExpandableCard title="Medical & Surgical History" expandedContent={expandedContent}>
      {cardContent}
    </ExpandableCard>
  );
}