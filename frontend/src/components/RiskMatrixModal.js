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
  low: 'bg-emerald-500 text-white',
  medium: 'bg-amber-500 text-slate-900',
  high: 'bg-red-500 text-white',
  extreme: 'bg-purple-600 text-white'
};

export default function RiskMatrixModal({ onClose }) {
  return (
    <div className="space-y-4">
      {/* Legend */}
      <div className="flex flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-emerald-500"></div>
          <span className="text-sm font-medium">Low</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-amber-500"></div>
          <span className="text-sm font-medium">Medium</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-red-500"></div>
          <span className="text-sm font-medium">High</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-purple-600"></div>
          <span className="text-sm font-medium">Extreme</span>
        </div>
      </div>

      {/* Matrix Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className="p-2 bg-slate-100 border font-bold text-slate-700 text-left" rowSpan={2}>
                LIKELIHOOD
              </th>
              <th className="p-2 bg-slate-900 text-white border text-center" colSpan={5}>
                CONSEQUENCE
              </th>
            </tr>
            <tr>
              {RISK_MATRIX.consequence.map((c, i) => (
                <th key={i} className="p-2 bg-slate-800 text-white border text-center text-xs font-medium min-w-[80px]">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {RISK_MATRIX.likelihood.map((l, li) => (
              <tr key={li}>
                <td className="p-2 bg-slate-100 border font-medium text-slate-700 text-sm">
                  {l}
                </td>
                {RISK_MATRIX.matrix[li].map((risk, ci) => (
                  <td key={ci} className={`p-2 border text-center font-bold uppercase text-xs ${riskColors[risk]}`}>
                    {risk}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Risk Level Descriptions */}
      <div className="space-y-2">
        <h4 className="font-bold text-slate-900 uppercase text-sm">Risk Level Actions</h4>
        <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200">
          <p className="font-bold text-emerald-800">LOW</p>
          <p className="text-sm text-emerald-700">Manage by routine procedures. Acceptable risk.</p>
        </div>
        <div className="p-3 bg-amber-50 rounded-lg border border-amber-200">
          <p className="font-bold text-amber-800">MEDIUM</p>
          <p className="text-sm text-amber-700">Management attention needed. Implement controls.</p>
        </div>
        <div className="p-3 bg-red-50 rounded-lg border border-red-200">
          <p className="font-bold text-red-800">HIGH</p>
          <p className="text-sm text-red-700">Senior management attention. Detailed action plan required.</p>
        </div>
        <div className="p-3 bg-purple-50 rounded-lg border border-purple-200">
          <p className="font-bold text-purple-800">EXTREME</p>
          <p className="text-sm text-purple-700">Immediate action required. Do NOT proceed.</p>
        </div>
      </div>

      <Button onClick={onClose} className="w-full bg-slate-900 text-white">
        Close
      </Button>
    </div>
  );
}
