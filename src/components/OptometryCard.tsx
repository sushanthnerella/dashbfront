import { Eye, Glasses } from 'lucide-react';
import { ExpandableCard } from './ExpandableCard';
import { EditableText } from './EditableText';
import { CardHeader } from './CardHeader';
import { OptometryData } from './patient';

interface OptometryCardProps {
  data: OptometryData;
  updateData: (path: (string | number)[], value: any) => void;
  isEditable: boolean;
}

export function OptometryCard({ data, updateData, isEditable }: OptometryCardProps) {
  const visionData = data?.vision ?? {};
  const autoRefraction = data?.autoRefraction ?? {};
  const finalGlasses = data?.finalGlasses ?? { rightEye: {}, leftEye: {} };
  const oldGlass = data?.oldGlass ?? { rightEye: {}, leftEye: {} };
  const additional = data?.additional ?? {
    gpAdvisedFor: '',
    gpAdvisedBy: '',
    useOfGlass: '',
    product: '',
  };

  // Define the expected vision rows - always show these even if empty
  const visionRows = [
    { key: 'unaided', label: 'Unaided' },
    { key: 'withGlass', label: 'With Glass' },
    { key: 'withPinhole', label: 'With Pinhole' },
    { key: 'bestCorrected', label: 'Best Corrected' },
  ];

  const updateField = (path: (string | number)[], value: any) => {
    updateData(['optometry', ...path], value);
  };

  const canEdit = Boolean(isEditable || updateData);

  const updateVision = (key: string, eye: 'rightEye' | 'leftEye', value: string) => {
    updateField(['vision', key, eye], value);
  };

  // Safer updater for finalGlasses using per-row storage. Previously multiple
  // rows used the same properties which caused edits to reflect across a column.
  // We'll store values under finalGlasses.rows[rowKey][eye][field] so each cell
  // is independent. To remain backward-compatible, when rows aren't present we
  // map legacy structure into rows on first write.
  const updateFinalGlasses = (rowKey: string, eye: 'rightEye' | 'leftEye', field: string, value: string) => {
    try {
      const legacy = data?.finalGlasses || { rightEye: {}, leftEye: {}, add: '', mDist: '' } as any;

      // Build current rows either from existing rows or from legacy structure
      const currentRows = (legacy.rows) ? { ...legacy.rows } : {
        Dist: {
          rightEye: { ...(legacy.rightEye || {}) },
          leftEye: { ...(legacy.leftEye || {}) }
        },
        Add: {
          rightEye: { va: legacy.add ?? '' },
          leftEye: { va: legacy.add ?? '' }
        },
        'M Dist': {
          rightEye: { va: legacy.mDist ?? '' },
          leftEye: { va: legacy.mDist ?? '' }
        }
      } as any;

      const updatedRows: any = {
        Dist: { rightEye: { ...(currentRows.Dist?.rightEye || {}) }, leftEye: { ...(currentRows.Dist?.leftEye || {}) } },
        Add: { rightEye: { ...(currentRows.Add?.rightEye || {}) }, leftEye: { ...(currentRows.Add?.leftEye || {}) } },
        'M Dist': { rightEye: { ...(currentRows['M Dist']?.rightEye || {}) }, leftEye: { ...(currentRows['M Dist']?.leftEye || {}) } }
      };

      // Ensure the row exists
      if (!updatedRows[rowKey]) updatedRows[rowKey] = { rightEye: {}, leftEye: {} };

      updatedRows[rowKey][eye] = { ...(updatedRows[rowKey][eye] || {}), [field]: value };

      const updated = { ...legacy, rows: updatedRows };
      updateField(['finalGlasses'], updated);
    } catch (e) {
      console.error('Failed to update finalGlasses', e);
    }
  };

  const cardContent = (
    <>
      <CardHeader icon={Eye} title="Optometry" />

      <div className="space-y-2 flex-1">
        <div className="bg-[#1a1a1a] rounded-lg p-2 border border-[#2a2a2a]">
          <div className="flex items-center justify-between">
            <span className="text-[#8B8B8B] text-xs">Vision (Unaided)</span>
            <div className="flex items-center gap-2">
              <EditableText
                value={visionData?.unaided?.rightEye ?? ''}
                onSave={(val) => updateVision('unaided', 'rightEye', val)}
                className="text-white text-xs text-center"
                isEditable={isEditable}
                evalField={`vision.unaided.rightEye`}
              />
              <span className="text-[#8B8B8B] text-xs">|</span>
              <EditableText
                value={visionData?.unaided?.leftEye ?? ''}
                onSave={(val) => updateVision('unaided', 'leftEye', val)}
                className="text-white text-xs text-center"
                isEditable={isEditable}
                evalField={`vision.unaided.leftEye`}
              />
            </div>
          </div>
        </div>

        <div className="bg-[#1a1a1a] rounded-lg p-2 border border-[#2a2a2a]">
          <div className="flex items-center justify-between">
            <span className="text-[#8B8B8B] text-xs">Final Glasses</span>
            <div className="flex items-center gap-2">
              <Glasses className="w-3 h-3 text-[#D4A574]" />
              {
                // Prefer per-row storage when available; fall back to legacy shape
              }
              {(() => {
                const legacy: any = finalGlasses || {};
                const rows: any = legacy.rows ?? undefined;
                const rightVal = (rows && rows['Dist'] && rows['Dist'].rightEye && rows['Dist'].rightEye.sph) ?? (legacy.rightEye && legacy.rightEye.sph) ?? '';
                return (
                  <EditableText
                    value={String(rightVal)}
                    onSave={(val) => updateFinalGlasses('Dist', 'rightEye', 'sph', val)}
                    className="text-white text-xs text-center"
                    isEditable={isEditable}
                  />
                );
              })()}
              <span className="text-[#8B8B8B] text-xs">/</span>
              {(() => {
                const legacy: any = finalGlasses || {};
                const rows: any = legacy.rows ?? undefined;
                const leftVal = (rows && rows['Dist'] && rows['Dist'].leftEye && rows['Dist'].leftEye.sph) ?? (legacy.leftEye && legacy.leftEye.sph) ?? '';
                return (
                  <EditableText
                    value={String(leftVal)}
                    onSave={(val) => updateFinalGlasses('Dist', 'leftEye', 'sph', val)}
                    className="text-white text-xs text-center"
                    isEditable={isEditable}
                  />
                );
              })()}
            </div>
          </div>
        </div>
      </div>
    </>
  );

  const expandedContent = (
    <div className="space-y-6">
      {/* Vision Section */}
      <div>
        <h4 className="text-[#D4A574] mb-3">Vision</h4>
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg overflow-hidden">
          <table className="w-full text-xs table-auto border-collapse">
            <thead>
              <tr className="bg-[#0a0a0a]">
                <th className="text-left p-2 text-[#8B8B8B] border-r border-[#2a2a2a]">Vision</th>
                <th className="text-center p-2 text-[#8B8B8B] border-r border-[#2a2a2a]">Right Eye</th>
                <th className="text-center p-2 text-[#8B8B8B]">Left Eye</th>
              </tr>
            </thead>
            <tbody>
              {visionRows.map(({ key, label }, i) => (
                <tr key={key} className={i % 2 === 0 ? 'bg-[#121212]' : 'bg-[#1a1a1a]'}>
                  <td className="p-2 text-white border-r border-[#2a2a2a]">
                    {label}
                  </td>
                  {['rightEye', 'leftEye'].map((eye) => (
                    <td
                      key={`${key}-${eye}`}
                      className="p-2 text-center border-r border-[#2a2a2a]"
                    >
                      <EditableText
                        value={(visionData as any)?.[key]?.[eye] ?? ''}
                        onSave={(val) => updateVision(key, eye as 'rightEye' | 'leftEye', val)}
                        className="text-white text-center"
                        isEditable={isEditable}
                        evalField={`vision.${key}.${eye}`}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Auto Refraction Detail */}
      <div>
        <h4 className="text-[#D4A574] mb-3">Auto Refraction Detail</h4>
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg overflow-hidden">
          <table className="w-full text-xs table-auto border-collapse">
            <thead>
              <tr className="bg-transparent">
                <th className="w-12 text-left p-1 border-r border-[#2a2a2a]"></th>
                <th className="text-center p-2 text-[#D4A574]" colSpan={3}>Right Eye</th>
                <th className="text-center p-2 text-[#D4A574]" colSpan={3}>Left Eye</th>
              </tr>
              <tr className="bg-[#0a0a0a]">
                {['Sph', 'Cyl', 'Axis', 'Sph', 'Cyl', 'Axis', 'Sph'].map((head, i) => (
                  <th key={i} className="text-center p-2 text-[#8B8B8B] border-r border-[#2a2a2a]">{head}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {['ur', 'dr'].map((type, idx) => (
                <tr key={type} className={idx === 0 ? 'bg-[#121212]' : 'bg-[#1a1a1a]'}>
                  <td className="p-2 text-white border-r border-[#2a2a2a] uppercase">{type}</td>
                  {['rightEye', 'leftEye'].map((eye) =>
                    ['sph', 'cyl', 'axis'].map((field) => (
                      <td
                        key={`${type}-${eye}-${field}`}
                        className="p-2 text-center border-r border-[#2a2a2a]"
                      >
                        <EditableText
                          value={String(((autoRefraction as any)?.[type] as any)?.[eye]?.[field] ?? '')}
                          onSave={(val) => updateField(['autoRefraction', type, eye, field], val)}
                          className="text-white text-center"
                          isEditable={canEdit}
                          evalField={`autoRefraction.${type}.${eye}.${field}`}
                        />
                      </td>
                    ))
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Final Glasses */}
      <div>
        <h4 className="text-[#D4A574] mb-3">Final Glasses</h4>
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg overflow-hidden">
          <table className="w-full text-xs table-auto border-collapse">
            <thead>
              <tr className="bg-transparent">
                <th className="text-left p-1 text-[#8B8B8B] border-r border-[#2a2a2a]" rowSpan={2}>Vision</th>
                <th className="text-center p-2 text-[#D4A574]" colSpan={6}>Right Eye</th>
                <th className="text-center p-2 text-[#D4A574]" colSpan={6}>Left Eye</th>
              </tr>
              <tr className="bg-[#0a0a0a]">
                {['Cyl', 'Axis', 'Sph', 'Prism', 'V/A', 'N.V.'].map((h, i) => (
                  <th key={`r-${i}`} className="text-center p-2 text-[#8B8B8B] border-r border-[#2a2a2a]">{h}</th>
                ))}
                {['Cyl', 'Axis', 'Sph', 'Prism', 'V/A', 'N.V.'].map((h, i) => (
                  <th key={`l-${i}`} className="text-center p-2 text-[#8B8B8B] border-r border-[#2a2a2a]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {['Dist', 'Add', 'M Dist'].map((rowKey, rowIdx) => (
                <tr key={rowKey} className={rowIdx % 2 === 0 ? 'bg-[#121212]' : 'bg-[#1a1a1a]'}>
                  <td className="p-2 text-white border-r border-[#2a2a2a]">{rowKey}</td>
                  {['rightEye', 'leftEye'].map((eye) => {
                    return ['cyl', 'axis', 'sph', 'prism', 'va', 'nv'].map((field) => {
                      // Prefer per-row storage when available (finalGlasses.rows).
                      const legacy: any = finalGlasses || {};
                      const rows: any = (legacy.rows) ? legacy.rows : undefined;

                      const legacyFallback = rowKey === 'Add' ? (legacy.add ?? '') : rowKey === 'M Dist' ? (legacy.mDist ?? '') : (legacy[eye as any] && legacy[eye as any][field]) || '';

                      const cellValue = (rows && rows[rowKey] && rows[rowKey][eye] && rows[rowKey][eye][field]) ?? legacyFallback ?? '';

                      return (
                        <td key={`${eye}-${rowKey}-${field}`} className="p-2 text-center border-r border-[#2a2a2a]">
                          <EditableText
                            value={String(cellValue)}
                            onSave={(val) => { try { updateFinalGlasses(rowKey, eye as 'rightEye' | 'leftEye', field, val); } catch (e) { console.error('Failed to save finalGlasses cell', e); } }}
                            className="text-white text-center"
                            isEditable={canEdit}
                            evalField={`finalGlasses.${rowKey}.${eye}.${field}`}
                            placeholder={rowKey === 'Add' ? 'N6' : '--'}
                          />
                        </td>
                      );
                    });
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* OLD GLASS (moved to end) */}

      {/* Additional Fields */}
      <div className="grid grid-cols-2 gap-4">
        {[
          ['GP Advised for Glasses', 'gpAdvisedFor'],
          ['GP Advised by', 'gpAdvisedBy'],
          ['Use of Glass', 'useOfGlass'],
          ['Product', 'product'],
        ].map(([label, key]) => (
          <div
            key={key}
            className={`bg-[#1a1a1a] rounded-lg p-3 border border-[#2a2a2a] ${
              key === 'product' ? 'col-span-2' : ''
            }`}
          >
            <p className="text-[#8B8B8B] text-xs mb-2">{label}</p>
            <EditableText
              value={additional?.[key as keyof typeof additional] ?? ''}
              onSave={(val) => updateField(['additional', key], val)}
              className="text-white text-xs"
              isEditable={canEdit}
              evalField={`optometry.additional.${key}`}
              placeholder={`Enter ${label.toLowerCase()}`}
            />
          </div>
        ))}
      </div>

      {/* OLD GLASS */}
      <div>
        <h4 className="text-[#D4A574] mb-3">OLD GLASS</h4>
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg overflow-hidden">
          <table className="w-full text-xs table-auto border-collapse">
            <thead>
              <tr className="bg-[#0a0a0a]">
                <th className="text-left p-2 text-[#8B8B8B] border-r border-[#2a2a2a]"></th>
                {['Cyl', 'Axis', 'Sph', 'V/A', 'Add'].map((head) => (
                  <th key={head} className="text-center p-2 text-[#8B8B8B] border-r border-[#2a2a2a] min-w-[4rem] w-16 whitespace-nowrap">{head}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {['rightEye', 'leftEye'].map((eye, i) => (
                <tr key={eye} className={i % 2 === 0 ? 'bg-[#121212]' : 'bg-[#1a1a1a]'}>
                  <td className="p-2 text-white border-r border-[#2a2a2a] capitalize">
                    {eye === 'rightEye' ? 'Right Eye' : 'Left Eye'}
                  </td>
                  {['cyl', 'axis', 'sph', 'va', 'add'].map((field) => (
                    <td key={`${eye}-${field}`} className="p-2 text-center border-r border-[#2a2a2a] min-w-[4rem] w-16 whitespace-nowrap">
                      <EditableText
                        value={String(((oldGlass as any)?.[eye] as any)?.[field] ?? '')}
                        onSave={(val) => updateField(['oldGlass', eye, field], val)}
                        className="text-white text-xs text-center"
                        isEditable={canEdit}
                        evalField={`oldGlass.${eye}.${field}`}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  return (
    <ExpandableCard title="Optometry" expandedContent={expandedContent}>
      {cardContent}
    </ExpandableCard>
  );
}
