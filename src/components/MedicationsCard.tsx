import { Pill, AlertCircle, Info, Plus, X } from 'lucide-react';
import { CardHeader } from './CardHeader';
import { ExpandableCard } from './ExpandableCard';
import { EditableText } from './EditableText';
import { DrugHistory, DrugAllergy, CurrentMedication } from './patient';

interface MedicationsCardProps {
  data: DrugHistory;
  updateData: (path: (string | number)[], value: any) => void;
  isEditable: boolean;
}

export function MedicationsCard({ data, updateData, isEditable }: MedicationsCardProps) {
  const { allergies = [], currentMeds = [], compliance, previousMeds } = data;

  const updateField = (path: (string | number)[], value: any) => {
    updateData(['drugHistory', ...path], value);
  };

  const addItem = (type: 'allergies' | 'currentMeds') => {
    const newItem =
      type === 'allergies'
        ? { id: Date.now().toString(), drug: '', reaction: '', severity: 'Mild' }
        : { id: Date.now().toString(), name: '', dosage: '', indication: '', started: '' };
    updateField([type], [...(type === 'allergies' ? allergies : currentMeds), newItem]);
  };

  const removeItem = (type: 'allergies' | 'currentMeds', id: string) => {
    const currentList = type === 'allergies' ? allergies : currentMeds;
    updateField([type], currentList.filter((item) => item.id !== id));
  };

  const updateItem = (
    type: 'allergies' | 'currentMeds',
    id: string,
    field: keyof DrugAllergy | keyof CurrentMedication,
    value: string
  ) => {
    const currentList = type === 'allergies' ? allergies : currentMeds;
    const index = currentList.findIndex((item) => item.id === id);
    if (index !== -1) updateField([type, index, field], value);
  };

  const updateCompliance = (field: keyof typeof compliance, value: string) => {
    updateField(['compliance', field], value);
  };

  const cardContent = (
    <>
      <CardHeader icon={Pill} title="Drug History" />
      <div className="space-y-3 flex-1">
        <div className="bg-[#1a1a1a] rounded-lg p-2 border border-[#2a2a2a]">
          <div className="flex items-center justify-between">
            <span className="text-[#8B8B8B] text-xs">Current Medications</span>
            <span className="text-white text-xs">{currentMeds.length}</span>
          </div>
        </div>
        <div className="bg-[#1a1a1a] rounded-lg p-2 border border-[#F44336]">
          <div className="flex items-center justify-between">
            <span className="text-[#8B8B8B] text-xs flex items-center gap-1">
              <AlertCircle className="w-3 h-3 text-[#F44336]" />
              Allergies
            </span>
            <span className="text-white text-xs">{allergies.length}</span>
          </div>
        </div>
      </div>
    </>
  );

  const expandedContent = (
    <div className="space-y-8">
      {/* ===================== DRUG ALLERGIES ===================== */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-5 h-5 text-[#F44336] mt-0.5" />
            <div>
              <h4 className="text-[#F44336] mb-1 text-sm font-medium">Drug Allergies</h4>
              <p className="text-[#8B8B8B] text-xs">Critical information - verify before prescribing</p>
            </div>
          </div>
          {isEditable && (
            <button
              onClick={() => addItem('allergies')}
              className="flex items-center gap-1 text-[#D4A574] hover:text-[#C9955E] text-xs transition-colors"
            >
              <Plus className="w-3 h-3" /> Add
            </button>
          )}
        </div>

        <div className="space-y-4">
          {allergies.map((allergy) => (
            <div
              key={allergy.id}
              className="bg-[#0a0a0a] rounded-lg p-4 border border-[#2a2a2a] hover:border-[#3a3a3a] transition-all"
            >
              <div className="flex items-center justify-between mb-3">
                <EditableText
                  value={allergy.drug}
                  onSave={(v) => updateItem('allergies', allergy.id, 'drug', v)}
                  isEditable={isEditable}
                  className="text-white text-sm font-medium truncate flex-1"
                  placeholder="Drug name"
                />
                <div className="flex items-center gap-2">
                  <select
                    value={allergy.severity}
                    onChange={(e) => updateItem('allergies', allergy.id, 'severity', e.target.value)}
                    disabled={!isEditable}
                    className={`rounded text-xs px-2 py-1 cursor-pointer border-none outline-none ${
                      allergy.severity === 'Severe'
                        ? 'bg-[#F44336] text-white'
                        : allergy.severity === 'Moderate'
                        ? 'bg-[#FFA726] text-[#0a0a0a]'
                        : 'bg-[#4CAF50] text-white'
                    }`}
                  >
                    <option value="Mild">Mild</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Severe">Severe</option>
                  </select>
                  {isEditable && (
                    <button
                      onClick={() => removeItem('allergies', allergy.id)}
                      className="p-1 text-[#8B8B8B] hover:text-[#F44336] transition-colors"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mt-2">
                <div className="text-[#8B8B8B] text-xs">Reaction:</div>
                <EditableText
                  value={allergy.reaction}
                  onSave={(v) => updateItem('allergies', allergy.id, 'reaction', v)}
                  isEditable={isEditable}
                  className="text-[#ccc] text-xs"
                  placeholder="Reaction details"
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ===================== CURRENT MEDICATIONS ===================== */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h4 className="text-[#D4A574] flex items-center gap-2 text-sm font-medium">
            <Pill className="w-4 h-4" />
            Current Medications
          </h4>
          {isEditable && (
            <button
              onClick={() => addItem('currentMeds')}
              className="flex items-center gap-1 text-[#D4A574] hover:text-[#C9955E] text-xs transition-colors"
            >
              <Plus className="w-3 h-3" /> Add
            </button>
          )}
        </div>

        <div className="space-y-4">
          {currentMeds.map((med) => (
            <div
              key={med.id}
              className="bg-[#1a1a1a] rounded-lg p-4 border border-[#2a2a2a] hover:border-[#3a3a3a] transition-all"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex-1">
                  <EditableText
                    value={med.name}
                    onSave={(v) => updateItem('currentMeds', med.id, 'name', v)}
                    isEditable={isEditable}
                    className="text-white font-medium text-sm"
                    placeholder="Medication Name"
                  />
                  <EditableText
                    value={med.dosage}
                    onSave={(v) => updateItem('currentMeds', med.id, 'dosage', v)}
                    isEditable={isEditable}
                    className="text-[#8B8B8B] text-xs"
                    placeholder="Dosage"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="flex items-center text-[#4CAF50] text-xs gap-1">
                    <div className="w-1.5 h-1.5 rounded-full bg-[#4CAF50]"></div>
                    Active
                  </span>
                  {isEditable && (
                    <button
                      onClick={() => removeItem('currentMeds', med.id)}
                      className="p-1 text-[#8B8B8B] hover:text-[#F44336] transition-colors"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mt-2">
                <div>
                  <p className="text-[#8B8B8B] text-xs mb-1">Indication</p>
                  <EditableText
                    value={med.indication}
                    onSave={(v) => updateItem('currentMeds', med.id, 'indication', v)}
                    isEditable={isEditable}
                    className="text-white text-xs"
                    placeholder="Indication"
                  />
                </div>
                <div>
                  <p className="text-[#8B8B8B] text-xs mb-1">Started</p>
                  <EditableText
                    value={med.started}
                    onSave={(v) => updateItem('currentMeds', med.id, 'started', v)}
                    isEditable={isEditable}
                    className="text-white text-xs"
                    placeholder="Start date"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ===================== MEDICATION COMPLIANCE ===================== */}
      <section className="bg-[#1a1a1a] rounded-lg p-4 border border-[#2a2a2a]">
        <div className="flex items-center gap-2 mb-3">
          <Info className="w-4 h-4 text-[#D4A574]" />
          <h4 className="text-[#D4A574] text-sm font-medium">Medication Compliance</h4>
        </div>
        <div className="space-y-2 text-xs">
          <div className="flex justify-between items-center">
            <span className="text-[#8B8B8B]">Adherence Rate</span>
            <EditableText
              value={compliance.adherenceRate}
              onSave={(v) => updateCompliance('adherenceRate', v)}
              isEditable={isEditable}
              className="text-white text-right"
              placeholder="e.g., 95%"
            />
          </div>
          <div className="flex justify-between items-center">
            <span className="text-[#8B8B8B]">Missed Doses (Last 30 days)</span>
            <EditableText
              value={compliance.missedDoses}
              onSave={(v) => updateCompliance('missedDoses', v)}
              isEditable={isEditable}
              className="text-white text-right"
              placeholder="e.g., 2"
            />
          </div>
          <div className="flex justify-between items-center">
            <span className="text-[#8B8B8B]">Last Refill</span>
            <EditableText
              value={compliance.lastRefill}
              onSave={(v) => updateCompliance('lastRefill', v)}
              isEditable={isEditable}
              className="text-white text-right"
              placeholder="e.g., 12 Oct 2025"
            />
          </div>
        </div>
      </section>

      {/* ===================== PREVIOUS MEDICATIONS ===================== */}
      <section className="bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg p-4">
        <p className="text-[#8B8B8B] text-xs mb-2 font-medium">Previous Medications (Discontinued)</p>
        <EditableText
          value={previousMeds}
          onSave={(v) => updateField(['previousMeds'], v)}
          isEditable={isEditable}
          className="text-white text-xs"
          placeholder="List discontinued medications..."
        />
      </section>
    </div>
  );

  return (
    <ExpandableCard title="Drug History" expandedContent={expandedContent}>
      {cardContent}
    </ExpandableCard>
  );
}
