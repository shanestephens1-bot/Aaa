import { Button } from '../components/ui/button';

function MatrixRow({ likelihood, rowData, rowIndex }) {
  const colors = {
    low: 'bg-emerald-500 text-white',
    medium: 'bg-amber-500 text-slate-900',
    high: 'bg-red-500 text-white',
    extreme: 'bg-purple-600 text-white'
  };
  
  return (
    <tr>
      <td className="p-2 bg-slate-100 border font-medium text-slate-700 text-sm">{likelihood}</td>
      <td className={`p-2 border text-center font-bold uppercase text-xs ${colors[rowData[0]]}`}>{rowData[0]}</td>
      <td className={`p-2 border text-center font-bold uppercase text-xs ${colors[rowData[1]]}`}>{rowData[1]}</td>
      <td className={`p-2 border text-center font-bold uppercase text-xs ${colors[rowData[2]]}`}>{rowData[2]}</td>
      <td className={`p-2 border text-center font-bold uppercase text-xs ${colors[rowData[3]]}`}>{rowData[3]}</td>
      <td className={`p-2 border text-center font-bold uppercase text-xs ${colors[rowData[4]]}`}>{rowData[4]}</td>
    </tr>
  );
}

export default function RiskMatrixModal({ onClose }) {
  const consequences = ['Insignificant', 'Minor', 'Moderate', 'Major', 'Catastrophic'];
  const likelihoods = ['Rare', 'Unlikely', 'Possible', 'Likely', 'Almost Certain'];
  const matrixData = [
    ['low', 'low', 'low', 'medium', 'medium'],
    ['low', 'low', 'medium', 'medium', 'high'],
    ['low', 'medium', 'medium', 'high', 'high'],
    ['medium', 'medium', 'high', 'high', 'extreme'],
    ['medium', 'high', 'high', 'extreme', 'extreme']
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <div className="flex items-center gap-2"><div className="w-6 h-6 rounded bg-emerald-500"></div><span className="text-sm font-medium">Low</span></div>
        <div className="flex items-center gap-2"><div className="w-6 h-6 rounded bg-amber-500"></div><span className="text-sm font-medium">Medium</span></div>
        <div className="flex items-center gap-2"><div className="w-6 h-6 rounded bg-red-500"></div><span className="text-sm font-medium">High</span></div>
        <div className="flex items-center gap-2"><div className="w-6 h-6 rounded bg-purple-600"></div><span className="text-sm font-medium">Extreme</span></div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className="p-2 bg-slate-100 border font-bold text-slate-700 text-left" rowSpan={2}>LIKELIHOOD</th>
              <th className="p-2 bg-slate-900 text-white border text-center" colSpan={5}>CONSEQUENCE</th>
            </tr>
            <tr>
              <th className="p-2 bg-slate-800 text-white border text-center text-xs font-medium min-w-[80px]">{consequences[0]}</th>
              <th className="p-2 bg-slate-800 text-white border text-center text-xs font-medium min-w-[80px]">{consequences[1]}</th>
              <th className="p-2 bg-slate-800 text-white border text-center text-xs font-medium min-w-[80px]">{consequences[2]}</th>
              <th className="p-2 bg-slate-800 text-white border text-center text-xs font-medium min-w-[80px]">{consequences[3]}</th>
              <th className="p-2 bg-slate-800 text-white border text-center text-xs font-medium min-w-[80px]">{consequences[4]}</th>
            </tr>
          </thead>
          <tbody>
            <MatrixRow likelihood={likelihoods[0]} rowData={matrixData[0]} rowIndex={0} />
            <MatrixRow likelihood={likelihoods[1]} rowData={matrixData[1]} rowIndex={1} />
            <MatrixRow likelihood={likelihoods[2]} rowData={matrixData[2]} rowIndex={2} />
            <MatrixRow likelihood={likelihoods[3]} rowData={matrixData[3]} rowIndex={3} />
            <MatrixRow likelihood={likelihoods[4]} rowData={matrixData[4]} rowIndex={4} />
          </tbody>
        </table>
      </div>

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

      <Button onClick={onClose} className="w-full bg-slate-900 text-white">Close</Button>
    </div>
  );
}
