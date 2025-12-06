// SpecialExaminationCard.tsx
import React, { useMemo } from 'react';
import { ScanEye, Microscope, Trash2, Plus, Check, X } from 'lucide-react';
import { ExpandableCard } from './ExpandableCard';
import { EditableText } from './EditableText';
import { CardHeader } from './CardHeader';

/**
 * SpecialExaminationCard
 *
 * Editable fields:
 * - indirectOphthalmoscopy.od / os
 * - gonioscopy.od / os
 * - slitLamp.{od|os}.{cornea, ac, lens, vitreous}
 * - pachymetry.od / os
 * - specularMicroscopy.od / os
 * - otherExams: table with add / edit / delete / toggle performed
 *
 * This component expects:
 *  - data: the `specialExamination` object from patient data (may be undefined)
 *  - updateData: function(path: (string|number)[], value: any) => void
 *  - isEditable: boolean (determines if editing is allowed)
 *
 * IMPORTANT: when calling updateData we prefix with ['specialExamination', ...path]
 * so the parent update function can set the right subtree in the main patient object.
 */

type ExamRow = {
  id?: string | number;
  name: string;
  findings: string;
  performed?: boolean;
};

interface SpecialExaminationCardProps {
  data?: any;
  updateData?: (path: (string | number)[], value: any) => void;
  isEditable?: boolean;
}

export function SpecialExaminationCard({
  data,
  updateData,
  isEditable = false,
}: SpecialExaminationCardProps) {
  // Safe getter with path traversal
  const get = (keys: string[], def: any = undefined) => {
    try {
      let cur: any = data || {};
      for (const k of keys) {
        if (cur == null) return def;
        cur = cur[k];
      }
      return cur === undefined ? def : cur;
    } catch {
      return def;
    }
  };

  // Generic wrapper to call parent's updateData with prefix 'specialExamination'
  const updateField = (path: (string | number)[], value: any) => {
    if (!updateData) return;
    updateData(['specialExamination', ...path], value);
  };

  // Provide safe defaults when a subtree is missing
  const indirectOphthalmoscopy: { od: string; os: string } = get(
    ['indirectOphthalmoscopy'],
    { od: 'Retina attached, no holes/tears, normal periphery', os: 'Retina attached, no holes/tears, normal periphery' }
  );

  const gonioscopy: { od: string; os: string } = get(
    ['gonioscopy'],
    { od: 'Open angle, Grade 4, No PAS, Pigmentation minimal', os: 'Open angle, Grade 4, No PAS, Pigmentation minimal' }
  );

  const slitLamp: any = get(
    ['slitLamp'],
    {
      od: { cornea: 'Clear, no deposits', ac: 'Deep, no cells/flare', lens: 'Clear', vitreous: 'Clear, no floaters' },
      os: { cornea: 'Clear, no deposits', ac: 'Deep, no cells/flare', lens: 'Early nuclear sclerosis', vitreous: 'Clear, few floaters' },
    }
  );

  const pachymetry: { od: string; os: string } = get(
    ['pachymetry'],
    { od: '545 μm', os: '548 μm' }
  );

  const specularMicroscopy: { od: string; os: string } = get(
    ['specularMicroscopy'],
    { od: 'ECD: 2500 cells/mm², Normal morphology', os: 'ECD: 2480 cells/mm², Normal morphology' }
  );

  const otherExams: ExamRow[] = get(
    ['otherExams'],
    [
      { id: 1, name: 'A-Scan Biometry', findings: 'Axial length OD: 23.5mm, OS: 23.8mm', performed: true },
      { id: 2, name: 'Keratometry', findings: 'OD: 42.5/43.0 @ 90°, OS: 42.8/43.2 @ 95°', performed: true },
    ]
  );

  // Generate a stable next id for new rows (simple numeric id fallback)
  const nextOtherExamId = useMemo(() => {
    if (!Array.isArray(otherExams) || otherExams.length === 0) return 1;
    const ids = otherExams.map((r) => (typeof r.id === 'number' ? r.id : NaN)).filter((n) => !isNaN(n));
    const max = ids.length ? Math.max(...ids) : 0;
    return max + 1;
  }, [otherExams]);

  // --- Table helpers for otherExams --- //
  const handleAddOtherExam = (anchorName?: string) => {
    const newRow: ExamRow = {
      id: nextOtherExamId,
      name: anchorName || 'New Exam',
      findings: '',
      performed: false,
    };
    const updated = Array.isArray(otherExams) ? [...otherExams, newRow] : [newRow];
    updateField(['otherExams'], updated);
  };

  const handleDeleteOtherExam = (index: number) => {
    if (!Array.isArray(otherExams)) return;
    const updated = otherExams.slice();
    updated.splice(index, 1);
    updateField(['otherExams'], updated);
  };

  const handleUpdateOtherExam = (index: number, changes: Partial<ExamRow>) => {
    const updated = Array.isArray(otherExams) ? otherExams.slice() : [];
    updated[index] = { ...updated[index], ...changes };
    updateField(['otherExams'], updated);
  };

  const handleTogglePerformed = (index: number) => {
    const row = otherExams[index];
    handleUpdateOtherExam(index, { performed: !row?.performed });
  };

  // Utility: used by EditableText to prevent edit when isEditable false
  const editableProp = isEditable;

  // Card content for collapsed state
  const cardContent = (
    <>
      <CardHeader icon={ScanEye} title="Special Examinations" />

      {/* Three small summary boxes */}
      <div className="space-y-2 flex-1">
        <div className="bg-[#1a1a1a] rounded-lg p-2 border border-[#2a2a2a]">
          <div className="flex items-center justify-between">
            <span className="text-[#8B8B8B] text-xs">Indirect Ophthalmoscopy</span>
            <span className="text-[#4CAF50] text-xs">Done</span>
          </div>
        </div>

        <div className="bg-[#1a1a1a] rounded-lg p-2 border border-[#2a2a2a]">
          <div className="flex items-center justify-between">
            <span className="text-[#8B8B8B] text-xs">Gonioscopy</span>
            <span className="text-[#4CAF50] text-xs">Done</span>
          </div>
        </div>

        <div className="bg-[#1a1a1a] rounded-lg p-2 border border-[#2a2a2a]">
          <div className="flex items-center justify-between">
            <span className="text-[#8B8B8B] text-xs">Slit Lamp</span>
            <span className="text-white text-xs">Examined</span>
          </div>
        </div>
      </div>
    </>
  );

  // Expanded content for full editing / display
  const expandedContent = (
    <div className="space-y-6">
      {/* Indirect Ophthalmoscopy */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <ScanEye className="w-4 h-4 text-[#D4A574]" />
          <h4 className="text-[#D4A574]">Indirect Ophthalmoscopy</h4>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg p-3">
            <div className="mb-2">
              <span className="text-[#8B8B8B] text-xs">OD (Right Eye)</span>
            </div>
            <div onClick={(e) => e.stopPropagation()}>
              <EditableText
                value={indirectOphthalmoscopy.od}
                onSave={(val) => updateField(['indirectOphthalmoscopy', 'od'], val)}
                className="text-white text-xs"
                placeholder="Enter OD findings"
                isEditable={editableProp}
              />
            </div>
          </div>

          <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg p-3">
            <div className="mb-2">
              <span className="text-[#8B8B8B] text-xs">OS (Left Eye)</span>
            </div>
            <div onClick={(e) => e.stopPropagation()}>
              <EditableText
                value={indirectOphthalmoscopy.os}
                onSave={(val) => updateField(['indirectOphthalmoscopy', 'os'], val)}
                className="text-white text-xs"
                placeholder="Enter OS findings"
                isEditable={editableProp}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Gonioscopy */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Microscope className="w-4 h-4 text-[#D4A574]" />
          <h4 className="text-[#D4A574]">Gonioscopy (Angle Assessment)</h4>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg p-3">
            <div className="mb-2">
              <span className="text-[#8B8B8B] text-xs">OD (Right Eye)</span>
            </div>
            <div onClick={(e) => e.stopPropagation()}>
              <EditableText
                value={gonioscopy.od}
                onSave={(val) => updateField(['gonioscopy', 'od'], val)}
                className="text-white text-xs"
                placeholder="Enter OD gonioscopy"
                isEditable={editableProp}
              />
            </div>
          </div>

          <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg p-3">
            <div className="mb-2">
              <span className="text-[#8B8B8B] text-xs">OS (Left Eye)</span>
            </div>
            <div onClick={(e) => e.stopPropagation()}>
              <EditableText
                value={gonioscopy.os}
                onSave={(val) => updateField(['gonioscopy', 'os'], val)}
                className="text-white text-xs"
                placeholder="Enter OS gonioscopy"
                isEditable={editableProp}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Slit Lamp */}
      <div>
        <h4 className="text-[#D4A574] mb-3">Slit Lamp Biomicroscopy</h4>

        <div className="grid grid-cols-2 gap-4">
          {/* OD */}
          <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg p-4">
            <h5 className="text-[#D4A574] text-xs mb-3">OD (Right Eye)</h5>
            <div className="space-y-2">
              <div>
                <div className="text-[#8B8B8B] text-xs mb-1">Cornea</div>
                <div onClick={(e) => e.stopPropagation()}>
                  <EditableText
                    value={slitLamp.od?.cornea || ''}
                    onSave={(val) => updateField(['slitLamp', 'od', 'cornea'], val)}
                    className="text-white text-xs"
                    placeholder="Cornea findings"
                    isEditable={editableProp}
                  />
                </div>
              </div>

              <div>
                <div className="text-[#8B8B8B] text-xs mb-1">Anterior Chamber</div>
                <div onClick={(e) => e.stopPropagation()}>
                  <EditableText
                    value={slitLamp.od?.ac || ''}
                    onSave={(val) => updateField(['slitLamp', 'od', 'ac'], val)}
                    className="text-white text-xs"
                    placeholder="Anterior chamber findings"
                    isEditable={editableProp}
                  />
                </div>
              </div>

              <div>
                <div className="text-[#8B8B8B] text-xs mb-1">Lens</div>
                <div onClick={(e) => e.stopPropagation()}>
                  <EditableText
                    value={slitLamp.od?.lens || ''}
                    onSave={(val) => updateField(['slitLamp', 'od', 'lens'], val)}
                    className="text-white text-xs"
                    placeholder="Lens findings"
                    isEditable={editableProp}
                  />
                </div>
              </div>

              <div>
                <div className="text-[#8B8B8B] text-xs mb-1">Vitreous</div>
                <div onClick={(e) => e.stopPropagation()}>
                  <EditableText
                    value={slitLamp.od?.vitreous || ''}
                    onSave={(val) => updateField(['slitLamp', 'od', 'vitreous'], val)}
                    className="text-white text-xs"
                    placeholder="Vitreous findings"
                    isEditable={editableProp}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* OS */}
          <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg p-4">
            <h5 className="text-[#D4A574] text-xs mb-3">OS (Left Eye)</h5>
            <div className="space-y-2">
              <div>
                <div className="text-[#8B8B8B] text-xs mb-1">Cornea</div>
                <div onClick={(e) => e.stopPropagation()}>
                  <EditableText
                    value={slitLamp.os?.cornea || ''}
                    onSave={(val) => updateField(['slitLamp', 'os', 'cornea'], val)}
                    className="text-white text-xs"
                    placeholder="Cornea findings"
                    isEditable={editableProp}
                  />
                </div>
              </div>

              <div>
                <div className="text-[#8B8B8B] text-xs mb-1">Anterior Chamber</div>
                <div onClick={(e) => e.stopPropagation()}>
                  <EditableText
                    value={slitLamp.os?.ac || ''}
                    onSave={(val) => updateField(['slitLamp', 'os', 'ac'], val)}
                    className="text-white text-xs"
                    placeholder="Anterior chamber findings"
                    isEditable={editableProp}
                  />
                </div>
              </div>

              <div>
                <div className="text-[#8B8B8B] text-xs mb-1">Lens</div>
                <div onClick={(e) => e.stopPropagation()}>
                  <EditableText
                    value={slitLamp.os?.lens || ''}
                    onSave={(val) => updateField(['slitLamp', 'os', 'lens'], val)}
                    className="text-white text-xs"
                    placeholder="Lens findings"
                    isEditable={editableProp}
                  />
                </div>
              </div>

              <div>
                <div className="text-[#8B8B8B] text-xs mb-1">Vitreous</div>
                <div onClick={(e) => e.stopPropagation()}>
                  <EditableText
                    value={slitLamp.os?.vitreous || ''}
                    onSave={(val) => updateField(['slitLamp', 'os', 'vitreous'], val)}
                    className="text-white text-xs"
                    placeholder="Vitreous findings"
                    isEditable={editableProp}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Pachymetry */}
      <div>
        <h4 className="text-[#D4A574] mb-3">Pachymetry (Corneal Thickness)</h4>

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg p-3">
            <div className="flex items-center justify-between">
              <span className="text-[#8B8B8B] text-xs">OD (Right Eye)</span>
              <div onClick={(e) => e.stopPropagation()}>
                <EditableText
                  value={pachymetry.od}
                  onSave={(val) => updateField(['pachymetry', 'od'], val)}
                  className="text-white text-xs text-right"
                  placeholder="e.g., 545 μm"
                  isEditable={editableProp}
                />
              </div>
            </div>
          </div>

          <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg p-3">
            <div className="flex items-center justify-between">
              <span className="text-[#8B8B8B] text-xs">OS (Left Eye)</span>
              <div onClick={(e) => e.stopPropagation()}>
                <EditableText
                  value={pachymetry.os}
                  onSave={(val) => updateField(['pachymetry', 'os'], val)}
                  className="text-white text-xs text-right"
                  placeholder="e.g., 548 μm"
                  isEditable={editableProp}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Specular Microscopy */}
      <div>
        <h4 className="text-[#D4A574] mb-3">Specular Microscopy (Endothelial Cell Count)</h4>

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg p-3">
            <div className="mb-2">
              <span className="text-[#8B8B8B] text-xs">OD (Right Eye)</span>
            </div>
            <div onClick={(e) => e.stopPropagation()}>
              <EditableText
                value={specularMicroscopy.od}
                onSave={(val) => updateField(['specularMicroscopy', 'od'], val)}
                className="text-white text-xs"
                placeholder="e.g., ECD: 2500 cells/mm², Normal morphology"
                isEditable={editableProp}
              />
            </div>
          </div>

          <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg p-3">
            <div className="mb-2">
              <span className="text-[#8B8B8B] text-xs">OS (Left Eye)</span>
            </div>
            <div onClick={(e) => e.stopPropagation()}>
              <EditableText
                value={specularMicroscopy.os}
                onSave={(val) => updateField(['specularMicroscopy', 'os'], val)}
                className="text-white text-xs"
                placeholder="e.g., ECD: 2480 cells/mm², Normal morphology"
                isEditable={editableProp}
              />
            </div>
          </div>
        </div>

        <p className="text-[#8B8B8B] text-xs mt-2">
          Tip: you can type extra descriptors like <span className="text-white">ECD: 2600</span> or <span className="text-white">Polymegathism</span>.
        </p>
      </div>

      {/* Other Special Examinations - table */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-[#D4A574]">Other Special Examinations</h4>
          <div className="flex items-center gap-2">
            {isEditable && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleAddOtherExam();
                }}
                className="flex items-center gap-2 text-xs px-2 py-1 rounded bg-[#D4A574] text-black"
              >
                <Plus className="w-3 h-3" /> Add Exam
              </button>
            )}
          </div>
        </div>

        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg overflow-hidden">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[#D4A574] bg-opacity-20">
                <th className="text-left p-2 text-[#8B8B8B] border-r border-[#2a2a2a]">Examination</th>
                <th className="text-left p-2 text-[#8B8B8B] border-r border-[#2a2a2a]">Findings</th>
                <th className="text-center p-2 text-[#8B8B8B]">Status</th>
                <th className="text-center p-2 text-[#8B8B8B]">Actions</th>
              </tr>
            </thead>
            <tbody>
              {Array.isArray(otherExams) && otherExams.length > 0 ? (
                otherExams.map((exam: any, index: number) => (
                  <tr key={exam?.id ?? index} className={index % 2 === 0 ? 'bg-[#121212]' : 'bg-[#1a1a1a]'}>
                    <td className="p-2 text-white border-r border-[#2a2a2a]" onClick={(e) => e.stopPropagation()}>
                      <EditableText
                        value={exam?.name || ''}
                        onSave={(val) => handleUpdateOtherExam(index, { name: val })}
                        isEditable={editableProp}
                        className="text-white"
                        placeholder="Exam name"
                      />
                    </td>

                    <td className="p-2 border-r border-[#2a2a2a]" onClick={(e) => e.stopPropagation()}>
                      <EditableText
                        value={exam?.findings || ''}
                        onSave={(val) => handleUpdateOtherExam(index, { findings: val })}
                        isEditable={editableProp}
                        className="text-white"
                        placeholder="Findings"
                      />
                    </td>

                    <td className="p-2 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!isEditable) return;
                          handleTogglePerformed(index);
                        }}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded ${exam?.performed ? 'bg-[#4CAF50] bg-opacity-20 text-[#4CAF50]' : 'bg-[#D4A574] bg-opacity-10 text-[#8B8B8B]'}`}
                        title={exam?.performed ? 'Mark as pending' : 'Mark as done'}
                      >
                        {exam?.performed ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                        <span className="text-xs">{exam?.performed ? 'Done' : 'Pending'}</span>
                      </button>
                    </td>

                    <td className="p-2 text-center">
                      <div className="flex items-center justify-center gap-2">
                        {isEditable && (
                          <>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteOtherExam(index);
                              }}
                              title="Delete"
                              className="p-1 rounded hover:bg-red-600 hover:bg-opacity-10"
                            >
                              <Trash2 className="w-4 h-4 text-[#FF6B6B]" />
                            </button>
                          </>
                        )}
                        {/* non-edit actions could go here (view, export, etc) */}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="p-4 text-center text-[#8B8B8B]">
                    No extra examinations recorded.
                    {isEditable && (
                      <div className="mt-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAddOtherExam();
                          }}
                          className="inline-flex items-center gap-2 px-3 py-1 rounded bg-[#D4A574] text-black text-xs"
                        >
                          <Plus className="w-3 h-3" /> Add first exam
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Abbreviations */}
      <div className="bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg p-4">
        <h5 className="text-[#8B8B8B] text-xs mb-2">Abbreviations</h5>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <p className="text-white">• PAS: Peripheral Anterior Synechiae</p>
          <p className="text-white">• ECD: Endothelial Cell Density</p>
          <p className="text-white">• AC: Anterior Chamber</p>
          <p className="text-white">• C/D: Cup to Disc Ratio</p>
        </div>
      </div>
    </div>
  );

  // Render final ExpandableCard
  return (
    <ExpandableCard title="Special Examination" expandedContent={expandedContent}>
      {cardContent}
    </ExpandableCard>
  );
}

export default SpecialExaminationCard;
