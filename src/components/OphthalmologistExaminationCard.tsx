import React from 'react';
import { Eye } from 'lucide-react';
import { ExpandableCard } from './ExpandableCard';
import { EditableText } from './EditableText';
import { CardHeader } from './CardHeader';

interface EyeExaminationData {
  ocularMovements: string;
  adnexa: string;
  lids: string;
  conjunctiva: string;
  cornea: string;
  ac: string;
  iris: string;
  pupil: string;
  lens: string;
  antVitreous: string;
  fundus: string;
}

interface OphthalmologistExaminationCardProps {
  data?: any;
  updateData?: (path: (string | number)[], value: any) => void;
  isEditable?: boolean;
}

export function OphthalmologistExaminationCard({
  data,
  updateData,
  isEditable = true,
}: OphthalmologistExaminationCardProps) {
  // `data` is the ophthalmologistExamination sub-object. get() reads
  // relative keys from that object. updateField will propagate updates
  // to the parent `activePatientData` by prefixing the root key.
  const get = (keys: string[], def = '') => {
    try {
      let cur: any = data || {};
      for (const k of keys) {
        if (cur == null) return def;
        cur = cur[k];
      }
      return cur == null ? def : cur;
    } catch {
      return def;
    }
  };

  const updateField = (path: (string | number)[], value: any) => {
    if (!updateData) return;
    // Ensure we write into the top-level `ophthalmologistExamination` slot
    updateData(['ophthalmologistExamination', ...path], value);
  };

  const keys: (keyof EyeExaminationData)[] = [
    'ocularMovements',
    'adnexa',
    'lids',
    'conjunctiva',
    'cornea',
    'ac',
    'iris',
    'pupil',
    'lens',
    'antVitreous',
    'fundus',
  ];

  const cardContent = (
    <>
      <CardHeader icon={Eye} title="Ophthalmologist Exam" />
      <div className="space-y-2 flex-1">
        {/* Visual Acuity Summary */}
        <div className="bg-[#1a1a1a] rounded-lg p-2 border border-[#2a2a2a]">
          <div className="flex items-center justify-between">
            <span className="text-[#8B8B8B] text-xs">Visual Acuity</span>
            <div className="flex items-center gap-2">
              <EditableText
                value={get(['visualAcuity', 'od'], '6/6')}
                onSave={(val) =>
                  updateField(['visualAcuity', 'od'], val)
                }
                className="text-white text-xs text-center"
                isEditable={isEditable}
              />
              <span className="text-[#8B8B8B] text-xs">|</span>
              <EditableText
                value={get(['visualAcuity', 'os'], '6/9')}
                onSave={(val) =>
                  updateField(['visualAcuity', 'os'], val)
                }
                className="text-white text-xs text-center"
                isEditable={isEditable}
              />
            </div>
          </div>
        </div>

        {/* Lens OD */}
        <div className="bg-[#1a1a1a] rounded-lg p-2 border border-[#2a2a2a]">
          <div className="flex items-center justify-between">
            <span className="text-[#8B8B8B] text-xs">Lens OD</span>
            <EditableText
              value={get(['od', 'lens'], '')}
              onSave={(val) => updateField(['od', 'lens'], val)}
              className="text-white text-xs"
              isEditable={isEditable}
            />
          </div>
        </div>

        {/* Lens OS */}
        <div className="bg-[#1a1a1a] rounded-lg p-2 border border-[#2a2a2a]">
          <div className="flex items-center justify-between">
            <span className="text-[#8B8B8B] text-xs">Lens OS</span>
            <EditableText
              value={get(['os', 'lens'], '')}
              onSave={(val) => updateField(['os', 'lens'], val)}
              className="text-white text-xs"
              isEditable={isEditable}
            />
          </div>
        </div>
      </div>
    </>
  );

  const expandedContent = (
    <div className="space-y-6">
      {/* Visual Acuity */}
      <div>
        <h4 className="text-[#D4A574] mb-3">Visual Acuity</h4>
        <div className="grid grid-cols-2 gap-4">
          {/* OD */}
          <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg p-3">
            <div className="text-center mb-2">
              <span className="text-[#8B8B8B] text-xs">OD (Right Eye)</span>
            </div>
            <EditableText
              value={get(['visualAcuity', 'od'], '6/6')}
              onSave={(val) =>
                updateField(['visualAcuity', 'od'], val)
              }
              className="text-white text-center"
              isEditable={isEditable}
            />
          </div>

          {/* OS */}
          <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg p-3">
            <div className="text-center mb-2">
              <span className="text-[#8B8B8B] text-xs">OS (Left Eye)</span>
            </div>
            <EditableText
              value={get(['visualAcuity', 'os'], '6/9')}
              onSave={(val) =>
                updateField(['visualAcuity', 'os'], val)
              }
              className="text-white text-center"
              isEditable={isEditable}
            />
          </div>
        </div>
      </div>

      {/* Eye Examination */}
      <div>
        <h4 className="text-[#D4A574] mb-3">Eye Examination</h4>
        <div className="grid grid-cols-2 gap-4">
          {/* OD (Right Eye) */}
          <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg p-4">
            <h5 className="text-[#D4A574] text-xs mb-3 text-center">OD (Right Eye)</h5>
            {keys.map((key) => (
              <div key={String(key)}>
                <div className="text-[#8B8B8B] text-xs mb-1 capitalize">
                  {String(key).replace(/([A-Z])/g, ' $1')}
                </div>
                <EditableText
                  value={get(['od', String(key)], '')}
                  onSave={(val) =>
                    updateField(['od', String(key)], val)
                  }
                  className="text-white text-xs"
                  isEditable={isEditable}
                />
              </div>
            ))}
          </div>

          {/* OS (Left Eye) */}
          <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg p-4">
            <h5 className="text-[#D4A574] text-xs mb-3 text-center">OS (Left Eye)</h5>
            {keys.map((key) => (
              <div key={String(key)}>
                <div className="text-[#8B8B8B] text-xs mb-1 capitalize">
                  {String(key).replace(/([A-Z])/g, ' $1')}
                </div>
                <EditableText
                  value={get(['os', String(key)], '')}
                  onSave={(val) =>
                    updateField(['os', String(key)], val)
                  }
                  className="text-white text-xs"
                  isEditable={isEditable}
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Abbreviations */}
      <div className="bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg p-4">
        <h5 className="text-[#8B8B8B] text-xs mb-2">Abbreviations</h5>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <p className="text-white">• C/D: Cup to Disc Ratio</p>
          <p className="text-white">• AC: Anterior Chamber</p>
          <p className="text-white">• RAPD: Relative Afferent Pupillary Defect</p>
          <p className="text-white">• OD: Right Eye (Oculus Dexter)</p>
          <p className="text-white">• OS: Left Eye (Oculus Sinister)</p>
        </div>
      </div>
    </div>
  );

  return (
    <ExpandableCard title="Ophthalmologist Examination" expandedContent={expandedContent}>
      {cardContent}
    </ExpandableCard>
  );
}
