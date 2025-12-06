import { useState } from 'react';
import { Maximize2, X } from 'lucide-react';

interface ExpandableCardProps {
  children: React.ReactNode;
  expandedContent?: React.ReactNode;
  title?: string;
}

export function ExpandableCard({ children, expandedContent, title }: ExpandableCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <>
      <div 
        className="bg-[#121212] rounded-lg p-6 border border-[#2a2a2a] transition-all duration-300 hover:border-[#D4A574] shadow-[0_0_30px_rgba(212,165,116,0.25)] hover:shadow-[0_0_40px_rgba(212,165,116,0.4)] cursor-pointer group relative h-full flex flex-col"
        onClick={() => setIsExpanded(true)}
      >
        <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
          <Maximize2 className="w-4 h-4 text-[#D4A574]" />
        </div>
        {children}
      </div>

      {/* Expanded Modal */}
      {isExpanded && (
        <div 
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-6"
          onClick={() => setIsExpanded(false)}
        >
          <div 
            className="bg-[#121212] rounded-lg border-2 border-[#D4A574] shadow-[0_0_60px_rgba(212,165,116,0.5)] max-w-4xl w-full max-h-[90vh] overflow-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-[#121212] border-b border-[#2a2a2a] px-6 py-4 flex items-center justify-between z-10">
              <h2 className="text-white">{title || 'Details'}</h2>
              <button 
                onClick={() => setIsExpanded(false)}
                className="p-2 hover:bg-[#1a1a1a] rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-[#8B8B8B] hover:text-[#D4A574]" />
              </button>
            </div>
            <div className="p-6">
              {expandedContent || children}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
