import { useState } from 'react';
import { Pill, Plus, X } from 'lucide-react';
import { ExpandableCard } from './ExpandableCard';
import { EditableText } from './EditableText';
import { CardHeader } from './CardHeader';

interface Medication {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  route: string;
  instructions: string;
}

interface MedicationPrescribedCardProps {
  data?: any;
  updateData?: (path: (string | number)[], value: any) => void;
  isEditable?: boolean;
}

export function MedicationPrescribedCard({
  data,
  updateData,
  isEditable = false,
}: MedicationPrescribedCardProps) {
  const medications: Medication[] =
    (data && data.items) || [
      {
        name: 'Timolol 0.5% Eye Drops',
        dosage: '1 drop',
        frequency: 'Twice daily',
        duration: '1 month',
        route: 'Both Eyes',
        instructions: 'Morning and evening',
      },
      {
        name: 'Latanoprost 0.005% Eye Drops',
        dosage: '1 drop',
        frequency: 'Once daily',
        duration: '1 month',
        route: 'Both Eyes',
        instructions: 'At bedtime',
      },
      {
        name: 'Carboxymethylcellulose 0.5%',
        dosage: '1-2 drops',
        frequency: '4 times daily',
        duration: '2 weeks',
        route: 'Both Eyes',
        instructions: 'As needed for dryness',
      },
    ];

  const summary = data?.summary || {
    datePrescribed: '18 Oct 2025',
    prescribedBy: 'Dr. Sarah Johnson',
    nextReview: '18 Nov 2025',
  };

  const addMedication = () => {
    const next = [
      ...medications,
      {
        name: 'New Medication',
        dosage: '1 drop',
        frequency: 'Twice daily',
        duration: '1 week',
        route: 'Both Eyes',
        instructions: 'As directed',
      },
    ];
    if (updateData) updateData(['medicationPrescribed', 'items'], next);
  };

  const removeMedication = (index: number) => {
    const next = medications.filter((_, i) => i !== index);
    if (updateData) updateData(['medicationPrescribed', 'items'], next);
  };

  const updateMedication = (index: number, field: keyof Medication, value: string) => {
    const updated = [...medications];
    updated[index] = { ...updated[index], [field]: value };
    if (updateData) updateData(['medicationPrescribed', 'items'], updated);
  };

  const updateSummary = (field: keyof typeof summary, value: string) => {
    const updated = { ...summary, [field]: value };
    if (updateData) updateData(['medicationPrescribed', 'summary'], updated);
  };

  // Compact dashboard view
  const cardContent = (
    <>
      <CardHeader icon={Pill} title="Medications Prescribed" />

      <div className="space-y-2 flex-1">
        {medications.slice(0, 3).map((med, index) => (
          <div
            key={index}
            className="bg-[#1a1a1a] rounded-lg p-2 border border-[#2a2a2a]"
          >
            <div className="flex items-center justify-between">
              <span className="text-[#8B8B8B] text-xs truncate flex-1">
                {med.name}
              </span>
              <span className="text-white text-xs ml-2">{med.frequency}</span>
            </div>
          </div>
        ))}
      </div>
    </>
  );

  // Expanded view (full editable layout)
  const expandedContent = (
    <div className="space-y-6">
      {/* Medications Table */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-[#D4A574]">Prescribed Medications</h4>
          {isEditable && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                addMedication();
              }}
              className="flex items-center gap-1 px-3 py-1 bg-[#D4A574] text-[#0a0a0a] rounded text-xs hover:bg-[#C9955E] transition-colors"
            >
              <Plus className="w-3 h-3" />
              Add Medication
            </button>
          )}
        </div>

        <div className="space-y-3">
          {medications.map((med, index) => (
            <div
              key={index}
              className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg p-4"
            >
              <div className="flex justify-between items-start mb-3">
                <div className="flex-1">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-[#8B8B8B] text-xs mb-1">
                        Medication Name
                      </div>
                      <div onClick={(e) => e.stopPropagation()}>
                        <EditableText
                          value={med.name}
                          onSave={(val) => updateMedication(index, 'name', val)}
                          className="text-white"
                          placeholder="Enter name"
                          isEditable={isEditable}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="text-[#8B8B8B] text-xs mb-1">Dosage</div>
                      <div onClick={(e) => e.stopPropagation()}>
                        <EditableText
                          value={med.dosage}
                          onSave={(val) =>
                            updateMedication(index, 'dosage', val)
                          }
                          className="text-white"
                          placeholder="Enter dosage"
                          isEditable={isEditable}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {isEditable && (
                  <div className="flex-shrink-0 ml-3">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        removeMedication(index);
                      }}
                      className="p-1 hover:bg-[#2a2a2a] rounded transition-colors"
                      aria-label="Remove medication"
                    >
                      <X className="w-3 h-3 text-[#8B8B8B] hover:text-[#EF4444]" />
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-4 mb-3">
                <div>
                  <div className="text-[#8B8B8B] text-xs mb-1">Frequency</div>
                  <div onClick={(e) => e.stopPropagation()}>
                    <EditableText
                      value={med.frequency}
                      onSave={(val) =>
                        updateMedication(index, 'frequency', val)
                      }
                      className="text-white"
                      placeholder="Enter frequency"
                      isEditable={isEditable}
                    />
                  </div>
                </div>

                <div>
                  <div className="text-[#8B8B8B] text-xs mb-1">Duration</div>
                  <div onClick={(e) => e.stopPropagation()}>
                    <EditableText
                      value={med.duration}
                      onSave={(val) =>
                        updateMedication(index, 'duration', val)
                      }
                      className="text-white"
                      placeholder="Enter duration"
                      isEditable={isEditable}
                    />
                  </div>
                </div>

                <div>
                  <div className="text-[#8B8B8B] text-xs mb-1">Route</div>
                  <div onClick={(e) => e.stopPropagation()}>
                    <EditableText
                      value={med.route}
                      onSave={(val) => updateMedication(index, 'route', val)}
                      className="text-white"
                      placeholder="Enter route"
                      isEditable={isEditable}
                    />
                  </div>
                </div>
              </div>

              <div>
                <div className="text-[#8B8B8B] text-xs mb-1">
                  Special Instructions
                </div>
                <div onClick={(e) => e.stopPropagation()}>
                  <EditableText
                    value={med.instructions}
                    onSave={(val) =>
                      updateMedication(index, 'instructions', val)
                    }
                    className="text-white text-xs"
                    placeholder="Enter special instructions"
                    isEditable={isEditable}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Prescription Summary */}
      <div className="bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg p-4">
        <h5 className="text-[#D4A574] text-xs mb-3">Prescription Summary</h5>
        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[#8B8B8B]">Total Medications:</span>
            <span className="text-white">{medications.length}</span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[#8B8B8B]">Date Prescribed:</span>
            <EditableText
              value={summary.datePrescribed}
              onSave={(val) => updateSummary('datePrescribed', val)}
              className="text-white"
              placeholder="Enter date"
              isEditable={isEditable}
            />
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[#8B8B8B]">Prescribed By:</span>
            <EditableText
              value={summary.prescribedBy}
              onSave={(val) => updateSummary('prescribedBy', val)}
              className="text-white"
              placeholder="Enter doctor name"
              isEditable={isEditable}
            />
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[#8B8B8B]">Next Review:</span>
            <EditableText
              value={summary.nextReview}
              onSave={(val) => updateSummary('nextReview', val)}
              className="text-white"
              placeholder="Enter next review date"
              isEditable={isEditable}
            />
          </div>
        </div>
      </div>

      {/* General Instructions */}
      <div className="bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg p-4">
        <h5 className="text-[#8B8B8B] text-xs mb-2">General Instructions</h5>
        <div className="space-y-1 text-xs">
          <EditableText
            value="• Wash hands before instilling eye drops"
            onSave={() => {}}
            isEditable={false}
            className="text-white"
          />
          <EditableText
            value="• Wait at least 5 minutes between different eye drop medications"
            onSave={() => {}}
            isEditable={false}
            className="text-white"
          />
          <EditableText
            value="• Store medications as per manufacturer's instructions"
            onSave={() => {}}
            isEditable={false}
            className="text-white"
          />
          <EditableText
            value="• Report any adverse reactions immediately"
            onSave={() => {}}
            isEditable={false}
            className="text-white"
          />
          <EditableText
            value="• Do not discontinue medications without consulting doctor"
            onSave={() => {}}
            isEditable={false}
            className="text-white"
          />
          <p className="text-[#8B8B8B] mt-2">
            Follow-up appointment scheduled for medication review
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <ExpandableCard
      title="Medication Prescribed"
      expandedContent={expandedContent}
    >
      {cardContent}
    </ExpandableCard>
  );
}
