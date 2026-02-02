import { useState } from 'react';
import { Button } from '../components/ui/button';

const RISK_MATRIX = {
  likelihood: ['Rare', 'Unlikely', 'Possible', 'Likely', 'Almost Certain'],
  consequence: ['Insignificant', 'Minor', 'Moderate', 'Major', 'Catastrophic'],
  matrix: [
    ['low', 'low', 'low', 'medium', 'medium'],
    ['low', 'low', 'medium', 'medium', 'high'],
    ['low', 'medium', 'medium', 'high', 'high'],
    ['medium', 'medium', 'high', 'high', 'extreme'],
    ['medium', 'high', 'high', 'extreme', 'extreme']
  ]
};

const riskColors = {
  low: { bg: 'bg-emerald-500', hover: 'hover:bg-emerald-600', text: 'text-white', border: 'border-emerald-600' },
  medium: { bg: 'bg-amber-500', hover: 'hover:bg-amber-600', text: 'text-slate-900', border: 'border-amber-600' },
  high: { bg: 'bg-red-500', hover: 'hover:bg-red-600', text: 'text-white', border: 'border-red-600' },
  extreme: { bg: 'bg-purple-600', hover: 'hover:bg-purple-700', text: 'text-white', border: 'border-purple-700' }
};

export default function InteractiveRiskMatrix({ onSelect, selectedRisk, onClose }) {
  const [hoveredCell, setHoveredCell] = useState(null);
  const [selection, setSelection] = useState(selectedRisk || null);

  const handleCellClick = (likelihoodIndex, consequenceIndex) => {
    const risk = RISK_MATRIX.matrix[likelihoodIndex][consequenceIndex];
    const newSelection = {
      likelihood: likelihoodIndex + 1,
      likelihood_label: RISK_MATRIX.likelihood[likelihoodIndex],
      consequence: consequenceIndex + 1,
      consequence_label: RISK_MATRIX.consequence[consequenceIndex],
      risk_level: risk
    };
    setSelection(newSelection);
  };

  const handleConfirm = () => {
    if (selection && onSelect) {
      onSelect(selection);
    }
    if (onClose) onClose();
  };

  const isSelected = (li, ci) => {
    return selection && selection.likelihood === li + 1 && selection.consequence === ci + 1;
  };

  return (
    <div className="space-y-4">
      {/* Legend */}
      <div className="flex flex-wrap gap-3 justify-center">
        <div className="flex items-center gap-2"><div className="w-6 h-6 rounded bg-emerald-500"></div><span className="text-sm">Low</span></div>
        <div className="flex items-center gap-2"><div className="w-6 h-6 rounded bg-amber-500"></div><span className="text-sm">Medium</span></div>
        <div className="flex items-center gap-2"><div className="w-6 h-6 rounded bg-red-500"></div><span className="text-sm">High</span></div>
        <div className="flex items-center gap-2"><div className="w-6 h-6 rounded bg-purple-600"></div><span className="text-sm">Extreme</span></div>
      </div>

      {/* Instructions */}
      <p className="text-center text-sm text-slate-600">Click a cell to select your risk level</p>

      {/* Interactive Matrix */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className="p-2 bg-slate-800 text-white border border-slate-700 font-bold text-left min-w-[100px]" rowSpan={2}>
                LIKELIHOOD<br/><span className="text-xs font-normal text-slate-400">(How likely?)</span>
              </th>
              <th className="p-2 bg-slate-900 text-white border border-slate-700 text-center" colSpan={5}>
                CONSEQUENCE <span className="text-xs font-normal text-slate-400">(How severe?)</span>
              </th>
            </tr>
            <tr>
              {RISK_MATRIX.consequence.map((c, i) => (
                <th key={i} className="p-2 bg-slate-800 text-white border border-slate-700 text-center text-xs font-medium min-w-[80px]">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {RISK_MATRIX.likelihood.map((l, li) => (
              <tr key={li}>
                <td className="p-2 bg-slate-100 border border-slate-300 font-medium text-slate-700 text-sm">
                  {l}
                </td>
                {RISK_MATRIX.matrix[li].map((risk, ci) => {
                  const colors = riskColors[risk];
                  const selected = isSelected(li, ci);
                  const hovered = hoveredCell?.li === li && hoveredCell?.ci === ci;
                  
                  return (
                    <td 
                      key={ci}
                      onClick={() => handleCellClick(li, ci)}
                      onMouseEnter={() => setHoveredCell({ li, ci })}
                      onMouseLeave={() => setHoveredCell(null)}
                      className={`
                        p-3 border-2 text-center font-bold uppercase text-xs cursor-pointer transition-all
                        ${colors.bg} ${colors.text} ${colors.hover}
                        ${selected ? `ring-4 ring-slate-900 ring-offset-2 scale-105 ${colors.border}` : 'border-transparent'}
                        ${hovered && !selected ? 'scale-102 brightness-110' : ''}
                      `}
                    >
                      {risk}
                      {selected && <span className="block text-[10px] mt-1">✓ SELECTED</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Selection Summary */}
      {selection && (
        <div className={`p-4 rounded-lg border-2 ${riskColors[selection.risk_level].border} ${riskColors[selection.risk_level].bg} ${riskColors[selection.risk_level].text}`}>
          <div className="text-center">
            <p className="text-lg font-bold">{selection.risk_level.toUpperCase()} RISK</p>
            <p className="text-sm opacity-90">
              {selection.likelihood_label} likelihood × {selection.consequence_label} consequence
            </p>
          </div>
        </div>
      )}

      {/* Risk Level Actions */}
      <div className="space-y-2 text-sm">
        <div className="p-2 bg-emerald-50 rounded border border-emerald-200">
          <span className="font-bold text-emerald-800">LOW:</span> <span className="text-emerald-700">Proceed with routine controls</span>
        </div>
        <div className="p-2 bg-amber-50 rounded border border-amber-200">
          <span className="font-bold text-amber-800">MEDIUM:</span> <span className="text-amber-700">Implement additional controls</span>
        </div>
        <div className="p-2 bg-red-50 rounded border border-red-200">
          <span className="font-bold text-red-800">HIGH:</span> <span className="text-red-700">Senior management approval required</span>
        </div>
        <div className="p-2 bg-purple-50 rounded border border-purple-200">
          <span className="font-bold text-purple-800">EXTREME:</span> <span className="text-purple-700">DO NOT PROCEED - Escalate immediately</span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <Button variant="outline" onClick={onClose} className="flex-1">Cancel</Button>
        <Button 
          onClick={handleConfirm} 
          disabled={!selection}
          className={`flex-1 ${selection ? `${riskColors[selection.risk_level].bg} ${riskColors[selection.risk_level].text}` : ''}`}
        >
          {selection ? `Confirm ${selection.risk_level.toUpperCase()} Risk` : 'Select a Risk Level'}
        </Button>
      </div>
    </div>
  );
}
