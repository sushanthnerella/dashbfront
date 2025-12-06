import { EditableText } from './EditableText';
import { ExpandableCard } from './ExpandableCard';
import { FileText, Clock, AlertCircle, Plus, X } from 'lucide-react';
import { CardHeader } from './CardHeader';
import { PresentingComplaints, Complaint } from './patient';

interface VitalSignsCardProps {
  data: PresentingComplaints;
  updateData: (path: (string | number)[], value: any) => void;
  isEditable: boolean;
}

export function VitalSignsCard({ data, updateData, isEditable }: VitalSignsCardProps) {
  const { complaints, history, timeline } = data;

  const updateComplaint = (id: string, field: 'complaint' | 'duration', value: string) => {
    const index = complaints.findIndex(c => c.id === id);
    if (index !== -1) {
      updateData(['presentingComplaints', 'complaints', index, field], value);
    }
  };

  const addComplaint = () => {
    const newComplaint: Complaint = {
      id: Date.now().toString(), 
      complaint: '', 
      duration: '' 
    };
    updateData(['presentingComplaints', 'complaints'], [...complaints, newComplaint]);
  };

  const removeComplaint = (id: string) => {
    if (complaints.length > 1) {
      const updatedComplaints = complaints.filter(c => c.id !== id);
      updateData(['presentingComplaints', 'complaints'], updatedComplaints);
    }
  };

  const updateHistory = (field: keyof typeof history, value: string) => {
    updateData(['presentingComplaints', 'history', field], value);
  };

  const cardContent = (
    <>
      <CardHeader icon={FileText} title="Presenting Complaints" />
      <div className="space-y-2 flex-1">
        {complaints.slice(0, 2).map((item) => (
          <div key={item.id} className="bg-[#1a1a1a] rounded-lg p-2 border border-[#2a2a2a]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start gap-2">
                <div className="flex-1 min-w-0">
                <EditableText
                  value={item.complaint}
                  onSave={(value) => updateComplaint(item.id, 'complaint', value)}
                  isEditable={isEditable}
                  className="text-white text-xs text-left justify-start"
                  placeholder="Enter complaint"
                  disableEval={true}
                />
              </div>
              <div className="flex items-center gap-1 flex-shrink-0">
                <Clock className="w-3 h-3 text-[#D4A574]" />
                <EditableText
                  value={item.duration}
                  onSave={(value) => updateComplaint(item.id, 'duration', value)}
                  isEditable={isEditable}
                  className="text-[#8B8B8B] text-xs whitespace-nowrap text-left justify-start"
                  placeholder="Duration"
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
    <div className="space-y-6">
      <div>
        <div className="flex items-center justify-between mb-4">
          <h4 className="text-[#D4A574] font-medium">Presenting Complaints</h4>
          {isEditable && (
            <button
              onClick={addComplaint}
              className="flex items-center gap-1 text-[#D4A574] hover:text-[#C9955E] text-xs transition-colors"
            >
              <Plus className="w-3 h-3" />
              Add Complaint
            </button>
          )}
        </div>
        <div className="space-y-3">
          {complaints.map((item, index) => (
            <div key={item.id} className="bg-[#1a1a1a] rounded-lg p-4 border border-[#2a2a2a]">
              <div className="flex items-start gap-3">
                <div className="flex-1 space-y-3">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-[#8B8B8B] text-xs">Complaint</p>
                      {complaints.length > 1 && (
                        <button
                          onClick={() => removeComplaint(item.id)}
                          className="text-[#8B8B8B] hover:text-[#F44336] transition-colors"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                    <EditableText
                      value={item.complaint}
                      onSave={(value) => updateComplaint(item.id, 'complaint', value)}
                      isEditable={isEditable}
                      className="text-white text-left"
                      placeholder="Enter complaint"
                      disableEval={true}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#D4A574]" />
                    <div className="flex-1">
                      <p className="text-[#8B8B8B] text-xs mb-1">Duration</p>
                      <EditableText
                        value={item.duration}
                        onSave={(value) => updateComplaint(item.id, 'duration', value)}
                        isEditable={isEditable}
                        className="text-white text-left"
                        placeholder="Enter duration"
                        disableEval={true}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h4 className="text-[#D4A574] mb-4">History of Presenting Complaint</h4>
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-[#1a1a1a] rounded-lg p-4 border border-[#2a2a2a]">
            <p className="text-[#8B8B8B] text-xs mb-2">Severity</p>
            <EditableText
              value={history.severity}
              onSave={(value) => updateHistory('severity', value)}
              isEditable={isEditable}
              className="text-white text-left"
              disableEval={true}
            />
          </div>

          <div className="bg-[#1a1a1a] rounded-lg p-4 border border-[#2a2a2a]">
            <p className="text-[#8B8B8B] text-xs mb-2">Onset</p>
              <EditableText
                value={history.onset}
                onSave={(value) => updateHistory('onset', value)}
                isEditable={isEditable}
                className="text-white text-left"
                disableEval={true}
              />
          </div>

          <div className="bg-[#1a1a1a] rounded-lg p-4 border border-[#2a2a2a]">
            <p className="text-[#8B8B8B] text-xs mb-2">Aggravating Factors</p>
            <EditableText
              value={history.aggravating}
              onSave={(value) => updateHistory('aggravating', value)}
              isEditable={isEditable}
              className="text-white text-left"
              disableEval={true}
            />
          </div>

          <div className="bg-[#1a1a1a] rounded-lg p-4 border border-[#2a2a2a]">
            <p className="text-[#8B8B8B] text-xs mb-2">Relieving Factors</p>
            <EditableText
              value={history.relieving}
              onSave={(value) => updateHistory('relieving', value)}
              isEditable={isEditable}
              className="text-white text-left"
              disableEval={true}
            />
          </div>
        </div>

        <div className="bg-[#1a1a1a] rounded-lg p-4 border border-[#2a2a2a] mt-3">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-[#FFA726] mt-0.5" />
            <div className="flex-1">
              <p className="text-[#8B8B8B] text-xs mb-2">Associated Symptoms</p>
              <EditableText
                value={history.associated}
                onSave={(value) => updateHistory('associated', value)}
                isEditable={isEditable}
                className="text-white text-left"
                disableEval={true}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg p-4">
        <p className="text-[#8B8B8B] text-xs mb-2">Timeline</p>
        <div className="space-y-2">
          {timeline.map(item => (
            <div key={item.id} className="flex items-center gap-2 text-xs">
              <div className="w-2 h-2 rounded-full bg-[#D4A574]"></div>
              <span className="text-[#8B8B8B]">{item.text}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <ExpandableCard title="Presenting Complaints & History" expandedContent={expandedContent}>
      {cardContent}
    </ExpandableCard>
  );
}