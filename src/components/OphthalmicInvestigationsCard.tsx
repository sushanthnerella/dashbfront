import { FileSearch, Eye, Scan, Activity } from 'lucide-react';
import { ExpandableCard } from './ExpandableCard';
import { EditableText } from './EditableText';
import { CardHeader } from './CardHeader';
import { OphthalmicInvestigationsData } from './patient';

interface Investigation {
  name: string;
  date: string;
  status: string;
  findings: string;
}

interface OphthalmicInvestigationsCardProps {
  data?: OphthalmicInvestigationsData;
  updateData?: (path: (string | number)[], value: any) => void;
  isEditable?: boolean;
}

export function OphthalmicInvestigationsCard({ data, updateData, isEditable = false }: OphthalmicInvestigationsCardProps) {
  const octFindings = data?.oct || { od: { cmt: '', rnfl: '', gcl: '', findings: '' }, os: { cmt: '', rnfl: '', gcl: '', findings: '' }, date: '', performedBy: '' };
  const ffaFindings = data?.ffa || { od: {}, os: {}, date: '', performedBy: '' };
  const hvfFindings = data?.hvf || { od: {}, os: {}, date: '', performedBy: '' };
  const otherInvestigations: Investigation[] = (data?.otherInvestigations as Investigation[]) || [];

  const setField = (path: (string | number)[], value: any) => {
    if (!updateData) return;
    updateData(['ophthalmicInvestigations', ...path], value);
  };

  const cardContent = (
    <>
      <CardHeader icon={FileSearch} title="Investigations" />
      <div className="space-y-2 flex-1">
        <div className="bg-[#1a1a1a] rounded-lg p-2 border border-[#2a2a2a]">
          <div className="flex items-center justify-between">
            <span className="text-[#8B8B8B] text-xs">OCT</span>
            <span className="text-[#4CAF50] text-xs">Completed</span>
          </div>
        </div>
        <div className="bg-[#1a1a1a] rounded-lg p-2 border border-[#2a2a2a]">
          <div className="flex items-center justify-between">
            <span className="text-[#8B8B8B] text-xs">HVF</span>
            <span className="text-[#4CAF50] text-xs">Completed</span>
          </div>
        </div>
        <div className="bg-[#1a1a1a] rounded-lg p-2 border border-[#2a2a2a]">
          <div className="flex items-center justify-between">
            <span className="text-[#8B8B8B] text-xs">FFA</span>
            <span className="text-[#8B8B8B] text-xs">Pending</span>
          </div>
        </div>
      </div>
    </>
  );

  const expandedContent = (
    <div className="space-y-6">
      {/* OCT Section */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Scan className="w-4 h-4 text-[#D4A574]" />
          <h4 className="text-[#D4A574]">OCT (Optical Coherence Tomography)</h4>
        </div>
        
        <div className="grid grid-cols-2 gap-4 mb-3">
          <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[#8B8B8B] text-xs">Date:</span>
              <div onClick={(e) => e.stopPropagation()}>
                <EditableText
                  value={octFindings.date || ''}
                  onSave={(val) => setField(['oct', 'date'], val)}
                  className="text-white text-xs"
                  isEditable={isEditable}
                />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#8B8B8B] text-xs">Performed By:</span>
              <div onClick={(e) => e.stopPropagation()}>
                <EditableText
                  value={octFindings.performedBy || ''}
                  onSave={(val) => setField(['oct', 'performedBy'], val)}
                  className="text-white text-xs"
                  isEditable={isEditable}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg overflow-hidden">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[#D4A574] bg-opacity-20">
                <th className="text-left p-2 text-[#8B8B8B] border-r border-[#2a2a2a]">Parameter</th>
                <th className="text-center p-2 text-[#D4A574] border-r border-[#2a2a2a]">OD (Right Eye)</th>
                <th className="text-center p-2 text-[#D4A574]">OS (Left Eye)</th>
              </tr>
            </thead>
            <tbody>
              <tr className="bg-[#121212]">
                <td className="p-2 text-white border-r border-[#2a2a2a]">CMT (μm)</td>
                <td className="p-2 text-center border-r border-[#2a2a2a]" onClick={(e) => e.stopPropagation()}>
                  <EditableText
                    value={(octFindings.od && (octFindings.od as any).cmt) || ''}
                    onSave={(val) => setField(['oct', 'od', 'cmt'], val)}
                    className="text-white text-center"
                    isEditable={isEditable}
                    evalField="CMT"
                  />
                </td>
                <td className="p-2 text-center" onClick={(e) => e.stopPropagation()}>
                  <EditableText
                    value={(octFindings.os && (octFindings.os as any).cmt) || ''}
                    onSave={(val) => setField(['oct', 'os', 'cmt'], val)}
                    className="text-white text-center"
                    isEditable={isEditable}
                    evalField="CMT"
                  />
                </td>
              </tr>
              <tr className="bg-[#1a1a1a]">
                <td className="p-2 text-white border-r border-[#2a2a2a]">RNFL</td>
                <td className="p-2 text-center border-r border-[#2a2a2a]" onClick={(e) => e.stopPropagation()}>
                    <EditableText
                      value={(octFindings.od && (octFindings.od as any).rnfl) || ''}
                      onSave={(val) => setField(['oct', 'od', 'rnfl'], val)}
                      className="text-white text-center"
                      isEditable={isEditable}
                    />
                </td>
                <td className="p-2 text-center" onClick={(e) => e.stopPropagation()}>
                  <EditableText
                    value={(octFindings.os && (octFindings.os as any).rnfl) || ''}
                    onSave={(val) => setField(['oct', 'os', 'rnfl'], val)}
                    className="text-white text-center"
                    isEditable={isEditable}
                  />
                </td>
              </tr>
              <tr className="bg-[#121212]">
                <td className="p-2 text-white border-r border-[#2a2a2a]">GCL</td>
                <td className="p-2 text-center border-r border-[#2a2a2a]" onClick={(e) => e.stopPropagation()}>
                  <EditableText
                    value={(octFindings.od && (octFindings.od as any).gcl) || ''}
                    onSave={(val) => setField(['oct', 'od', 'gcl'], val)}
                    className="text-white text-center"
                    isEditable={isEditable}
                  />
                </td>
                <td className="p-2 text-center" onClick={(e) => e.stopPropagation()}>
                  <EditableText
                    value={(octFindings.os && (octFindings.os as any).gcl) || ''}
                    onSave={(val) => setField(['oct', 'os', 'gcl'], val)}
                    className="text-white text-center"
                    isEditable={isEditable}
                  />
                </td>
              </tr>
              <tr className="bg-[#1a1a1a]">
                <td className="p-2 text-white border-r border-[#2a2a2a]">Findings</td>
                <td className="p-2 text-center border-r border-[#2a2a2a]" onClick={(e) => e.stopPropagation()}>
                  <EditableText
                    value={(octFindings.od && (octFindings.od as any).findings) || ''}
                    onSave={(val) => setField(['oct', 'od', 'findings'], val)}
                    className="text-white text-center"
                    isEditable={isEditable}
                  />
                </td>
                <td className="p-2 text-center" onClick={(e) => e.stopPropagation()}>
                  <EditableText
                    value={(octFindings.os && (octFindings.os as any).findings) || ''}
                    onSave={(val) => setField(['oct', 'os', 'findings'], val)}
                    className="text-white text-center"
                    isEditable={isEditable}
                  />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* HVF Section */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Activity className="w-4 h-4 text-[#D4A574]" />
          <h4 className="text-[#D4A574]">HVF (Humphrey Visual Field)</h4>
        </div>
        
        <div className="grid grid-cols-2 gap-4 mb-3">
          <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[#8B8B8B] text-xs">Date:</span>
              <div onClick={(e) => e.stopPropagation()}>
                <EditableText
                  value={hvfFindings.date || ''}
                  onSave={(val) => setField(['hvf', 'date'], val)}
                  className="text-white text-xs"
                  isEditable={isEditable}
                />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#8B8B8B] text-xs">Performed By:</span>
              <div onClick={(e) => e.stopPropagation()}>
                <EditableText
                  value={hvfFindings.performedBy || ''}
                  onSave={(val) => setField(['hvf', 'performedBy'], val)}
                  className="text-white text-xs"
                  isEditable={isEditable}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg overflow-hidden">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[#D4A574] bg-opacity-20">
                <th className="text-left p-2 text-[#8B8B8B] border-r border-[#2a2a2a]">Parameter</th>
                <th className="text-center p-2 text-[#D4A574] border-r border-[#2a2a2a]">OD (Right Eye)</th>
                <th className="text-center p-2 text-[#D4A574]">OS (Left Eye)</th>
              </tr>
            </thead>
            <tbody>
              <tr className="bg-[#121212]">
                <td className="p-2 text-white border-r border-[#2a2a2a]">MD (dB)</td>
                <td className="p-2 text-center border-r border-[#2a2a2a]" onClick={(e) => e.stopPropagation()}>
                    <EditableText
                    value={(hvfFindings.od && (hvfFindings.od as any).md) || ''}
                    onSave={(val) => setField(['hvf', 'od', 'md'], val)}
                    className="text-white text-center"
                    isEditable={isEditable}
                    evalField="MD"
                  />
                </td>
                <td className="p-2 text-center" onClick={(e) => e.stopPropagation()}>
                  <EditableText
                    value={(hvfFindings.os && (hvfFindings.os as any).md) || ''}
                    onSave={(val) => setField(['hvf', 'os', 'md'], val)}
                    className="text-white text-center"
                    isEditable={isEditable}
                    evalField="MD"
                  />
                </td>
              </tr>
              <tr className="bg-[#1a1a1a]">
                <td className="p-2 text-white border-r border-[#2a2a2a]">PSD (dB)</td>
                <td className="p-2 text-center border-r border-[#2a2a2a]" onClick={(e) => e.stopPropagation()}>
                  <EditableText
                    value={(hvfFindings.od && (hvfFindings.od as any).psd) || ''}
                    onSave={(val) => setField(['hvf', 'od', 'psd'], val)}
                    className="text-white text-center"
                    isEditable={isEditable}
                    evalField="PSD"
                  />
                </td>
                <td className="p-2 text-center" onClick={(e) => e.stopPropagation()}>
                  <EditableText
                    value={(hvfFindings.os && (hvfFindings.os as any).psd) || ''}
                    onSave={(val) => setField(['hvf', 'os', 'psd'], val)}
                    className="text-white text-center"
                    isEditable={isEditable}
                    evalField="PSD"
                  />
                </td>
              </tr>
              <tr className="bg-[#121212]">
                <td className="p-2 text-white border-r border-[#2a2a2a]">VFI (%)</td>
                <td className="p-2 text-center border-r border-[#2a2a2a]" onClick={(e) => e.stopPropagation()}>
                    <EditableText
                    value={(hvfFindings.od && (hvfFindings.od as any).vfi) || ''}
                    onSave={(val) => setField(['hvf', 'od', 'vfi'], val)}
                    className="text-white text-center"
                    isEditable={isEditable}
                    evalField="VFI"
                  />
                </td>
                <td className="p-2 text-center" onClick={(e) => e.stopPropagation()}>
                  <EditableText
                    value={(hvfFindings.os && (hvfFindings.os as any).vfi) || ''}
                    onSave={(val) => setField(['hvf', 'os', 'vfi'], val)}
                    className="text-white text-center"
                    isEditable={isEditable}
                    evalField="VFI"
                  />
                </td>
              </tr>
              <tr className="bg-[#1a1a1a]">
                <td className="p-2 text-white border-r border-[#2a2a2a]">Reliability</td>
                <td className="p-2 text-center border-r border-[#2a2a2a]" onClick={(e) => e.stopPropagation()}>
                  <EditableText
                    value={(hvfFindings.od && (hvfFindings.od as any).reliability) || ''}
                    onSave={(val) => setField(['hvf', 'od', 'reliability'], val)}
                    className="text-white text-center"
                    isEditable={isEditable}
                  />
                </td>
                <td className="p-2 text-center" onClick={(e) => e.stopPropagation()}>
                  <EditableText
                    value={(hvfFindings.os && (hvfFindings.os as any).reliability) || ''}
                    onSave={(val) => setField(['hvf', 'os', 'reliability'], val)}
                    className="text-white text-center"
                    isEditable={isEditable}
                  />
                </td>
              </tr>
              <tr className="bg-[#121212]">
                <td className="p-2 text-white border-r border-[#2a2a2a]">Findings</td>
                <td className="p-2 text-center border-r border-[#2a2a2a]" onClick={(e) => e.stopPropagation()}>
                  <EditableText
                    value={(hvfFindings.od && (hvfFindings.od as any).findings) || ''}
                    onSave={(val) => setField(['hvf', 'od', 'findings'], val)}
                    className="text-white text-center"
                    isEditable={isEditable}
                  />
                </td>
                <td className="p-2 text-center" onClick={(e) => e.stopPropagation()}>
                  <EditableText
                    value={(hvfFindings.os && (hvfFindings.os as any).findings) || ''}
                    onSave={(val) => setField(['hvf', 'os', 'findings'], val)}
                    className="text-white text-center"
                    isEditable={isEditable}
                  />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* FFA Section */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Eye className="w-4 h-4 text-[#D4A574]" />
          <h4 className="text-[#D4A574]">FFA (Fundus Fluorescein Angiography)</h4>
        </div>
        
        <div className="grid grid-cols-2 gap-4 mb-3">
          <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[#8B8B8B] text-xs">Date:</span>
              <div onClick={(e) => e.stopPropagation()}>
                <EditableText
                  value={String((ffaFindings as any).date || '')}
                  onSave={(val) => {
                    try { setField(['ffa', 'date'], val); } catch (e) { console.error('Failed to save FFA date', e); }
                  }}
                  className="text-white text-xs"
                  placeholder="Not scheduled"
                  isEditable={isEditable}
                />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#8B8B8B] text-xs">Performed By:</span>
              <div onClick={(e) => e.stopPropagation()}>
                <EditableText
                  value={String((ffaFindings as any).performedBy || '')}
                  onSave={(val) => {
                    try { setField(['ffa', 'performedBy'], val); } catch (e) { console.error('Failed to save FFA performedBy', e); }
                  }}
                  className="text-white text-xs"
                  placeholder="--"
                  isEditable={isEditable}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg overflow-hidden">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[#D4A574] bg-opacity-20">
                <th className="text-left p-2 text-[#8B8B8B] border-r border-[#2a2a2a]">Phase</th>
                <th className="text-center p-2 text-[#D4A574] border-r border-[#2a2a2a]">OD (Right Eye)</th>
                <th className="text-center p-2 text-[#D4A574]">OS (Left Eye)</th>
              </tr>
            </thead>
            <tbody>
              <tr className="bg-[#121212]">
                <td className="p-2 text-white border-r border-[#2a2a2a]">Arterial Phase</td>
                <td className="p-2 text-center border-r border-[#2a2a2a]" onClick={(e) => e.stopPropagation()}>
                  <EditableText
                    value={((ffaFindings.od && (ffaFindings.od as any).arterialPhase) || '') as string}
                    onSave={(val) => { try { setField(['ffa', 'od', 'arterialPhase'], val); } catch (e) { console.error('Failed to save FFA od.arterialPhase', e); } }}
                    className="text-white text-center"
                    isEditable={isEditable}
                  />
                </td>
                <td className="p-2 text-center" onClick={(e) => e.stopPropagation()}>
                  <EditableText
                    value={((ffaFindings.os && (ffaFindings.os as any).arterialPhase) || '') as string}
                    onSave={(val) => { try { setField(['ffa', 'os', 'arterialPhase'], val); } catch (e) { console.error('Failed to save FFA os.arterialPhase', e); } }}
                    className="text-white text-center"
                    isEditable={isEditable}
                  />
                </td>
              </tr>
              <tr className="bg-[#1a1a1a]">
                <td className="p-2 text-white border-r border-[#2a2a2a]">Venous Phase</td>
                <td className="p-2 text-center border-r border-[#2a2a2a]" onClick={(e) => e.stopPropagation()}>
                  <EditableText
                    value={((ffaFindings.od && (ffaFindings.od as any).venousPhase) || '') as string}
                    onSave={(val) => { try { setField(['ffa', 'od', 'venousPhase'], val); } catch (e) { console.error('Failed to save FFA od.venousPhase', e); } }}
                    className="text-white text-center"
                    isEditable={isEditable}
                  />
                </td>
                <td className="p-2 text-center" onClick={(e) => e.stopPropagation()}>
                  <EditableText
                    value={((ffaFindings.os && (ffaFindings.os as any).venousPhase) || '') as string}
                    onSave={(val) => { try { setField(['ffa', 'os', 'venousPhase'], val); } catch (e) { console.error('Failed to save FFA os.venousPhase', e); } }}
                    className="text-white text-center"
                    isEditable={isEditable}
                  />
                </td>
              </tr>
              <tr className="bg-[#121212]">
                <td className="p-2 text-white border-r border-[#2a2a2a]">Late Phase</td>
                <td className="p-2 text-center border-r border-[#2a2a2a]" onClick={(e) => e.stopPropagation()}>
                  <EditableText
                    value={((ffaFindings.od && (ffaFindings.od as any).latePhase) || '') as string}
                    onSave={(val) => { try { setField(['ffa', 'od', 'latePhase'], val); } catch (e) { console.error('Failed to save FFA od.latePhase', e); } }}
                    className="text-white text-center"
                    isEditable={isEditable}
                  />
                </td>
                <td className="p-2 text-center" onClick={(e) => e.stopPropagation()}>
                  <EditableText
                    value={((ffaFindings.os && (ffaFindings.os as any).latePhase) || '') as string}
                    onSave={(val) => { try { setField(['ffa', 'os', 'latePhase'], val); } catch (e) { console.error('Failed to save FFA os.latePhase', e); } }}
                    className="text-white text-center"
                    isEditable={isEditable}
                  />
                </td>
              </tr>
              <tr className="bg-[#1a1a1a]">
                <td className="p-2 text-white border-r border-[#2a2a2a]">Findings</td>
                <td className="p-2 text-center border-r border-[#2a2a2a]" onClick={(e) => e.stopPropagation()}>
                  <EditableText
                    value={((ffaFindings.od && (ffaFindings.od as any).findings) || '') as string}
                    onSave={(val) => { try { setField(['ffa', 'od', 'findings'], val); } catch (e) { console.error('Failed to save FFA od.findings', e); } }}
                    className="text-white text-center"
                    isEditable={isEditable}
                  />
                </td>
                <td className="p-2 text-center" onClick={(e) => e.stopPropagation()}>
                  <EditableText
                    value={((ffaFindings.os && (ffaFindings.os as any).findings) || '') as string}
                    onSave={(val) => { try { setField(['ffa', 'os', 'findings'], val); } catch (e) { console.error('Failed to save FFA os.findings', e); } }}
                    className="text-white text-center"
                    isEditable={isEditable}
                  />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Other Investigations */}
      <div>
        <h4 className="text-[#D4A574] mb-3">Other Investigations</h4>
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg overflow-hidden">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[#D4A574] bg-opacity-20">
                <th className="text-left p-2 text-[#8B8B8B] border-r border-[#2a2a2a]">Investigation</th>
                <th className="text-center p-2 text-[#8B8B8B] border-r border-[#2a2a2a]">Date</th>
                <th className="text-center p-2 text-[#8B8B8B] border-r border-[#2a2a2a]">Status</th>
                <th className="text-center p-2 text-[#8B8B8B]">Findings</th>
              </tr>
            </thead>
            <tbody>
              {otherInvestigations.map((investigation, index) => (
                <tr key={index} className={index % 2 === 0 ? 'bg-[#121212]' : 'bg-[#1a1a1a]'}>
                  <td className="p-2 border-r border-[#2a2a2a]" onClick={(e) => e.stopPropagation()}>
                    <EditableText
                      value={investigation.name}
                      onSave={(val) => {
                        const updated = [...otherInvestigations];
                        updated[index].name = val;
                        setField(['otherInvestigations'], updated);
                      }}
                      className="text-white"
                    />
                  </td>
                  <td className="p-2 text-center border-r border-[#2a2a2a]" onClick={(e) => e.stopPropagation()}>
                    <EditableText
                      value={investigation.date}
                      onSave={(val) => {
                        const updated = [...otherInvestigations];
                        updated[index].date = val;
                        setField(['otherInvestigations'], updated);
                      }}
                      className="text-white text-center"
                    />
                  </td>
                  <td className="p-2 text-center border-r border-[#2a2a2a]">
                    <span className={`px-2 py-0.5 rounded ${
                      investigation.status === 'Completed' 
                        ? 'bg-[#4CAF50] bg-opacity-30 text-[#4CAF50]' 
                        : 'bg-[#8B8B8B] bg-opacity-30 text-[#8B8B8B]'
                    }`}>
                      {investigation.status}
                    </span>
                  </td>
                  <td className="p-2 text-center" onClick={(e) => e.stopPropagation()}>
                    <EditableText
                      value={investigation.findings}
                      onSave={(val) => {
                        const updated = [...otherInvestigations];
                        updated[index].findings = val;
                        setField(['otherInvestigations'], updated);
                      }}
                      className="text-white text-center"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Abbreviations Guide */}
      <div className="bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg p-4">
        <h5 className="text-[#8B8B8B] text-xs mb-2">Abbreviations</h5>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <p className="text-white">• CMT: Central Macular Thickness</p>
          <p className="text-white">• RNFL: Retinal Nerve Fiber Layer</p>
          <p className="text-white">• GCL: Ganglion Cell Layer</p>
          <p className="text-white">• MD: Mean Deviation</p>
          <p className="text-white">• PSD: Pattern Standard Deviation</p>
          <p className="text-white">• VFI: Visual Field Index</p>
          <p className="text-white">• OD: Right Eye (Oculus Dexter)</p>
          <p className="text-white">• OS: Left Eye (Oculus Sinister)</p>
        </div>
      </div>
    </div>
  );

  return (
    <ExpandableCard title="Ophthalmological Investigations" expandedContent={expandedContent}>
      {cardContent}
    </ExpandableCard>
  );
}