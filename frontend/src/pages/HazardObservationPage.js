import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Badge } from '../components/ui/badge';
import { toast } from 'sonner';
import axios from 'axios';
import SignatureCanvas from 'react-signature-canvas';
import { Shield, Camera, CheckCircle, AlertTriangle, X, AlertOctagon, Eye, Zap, Leaf, HelpCircle } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const HAZARD_TYPES = [
  { id: 'unsafe_act', label: 'Unsafe Act', icon: Zap, description: 'Someone doing something unsafe' },
  { id: 'unsafe_condition', label: 'Unsafe Condition', icon: AlertTriangle, description: 'Hazardous equipment/environment' },
  { id: 'near_miss', label: 'Near Miss', icon: AlertOctagon, description: 'Almost resulted in injury/damage' },
  { id: 'environmental', label: 'Environmental', icon: Leaf, description: 'Spill, emission, waste issue' },
  { id: 'other', label: 'Other', icon: HelpCircle, description: 'Other safety concern' }
];

const RISK_LEVELS = [
  { id: 'low', label: 'Low', color: 'bg-emerald-500', description: 'Minor concern, routine fix' },
  { id: 'medium', label: 'Medium', color: 'bg-amber-500', description: 'Needs attention soon' },
  { id: 'high', label: 'High', color: 'bg-red-500', description: 'Serious - immediate action' },
  { id: 'extreme', label: 'Extreme', color: 'bg-purple-600', description: 'Critical - stop work' }
];

export default function HazardObservationPage() {
  const { user, getAuthHeaders } = useAuth();
  const navigate = useNavigate();
  const signatureRef = useRef(null);

  const [workplaces, setWorkplaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Form state
  const [workplaceId, setWorkplaceId] = useState('');
  const [location, setLocation] = useState('');
  const [hazardType, setHazardType] = useState('');
  const [description, setDescription] = useState('');
  const [riskLevel, setRiskLevel] = useState('');
  const [immediateAction, setImmediateAction] = useState('');
  const [suggestedControls, setSuggestedControls] = useState('');
  const [photos, setPhotos] = useState([]);
  const [witnesses, setWitnesses] = useState('');
  const [signatureData, setSignatureData] = useState('');

  useEffect(() => {
    fetchWorkplaces();
  }, []);

  const fetchWorkplaces = async () => {
    try {
      const res = await axios.get(`${API}/workplaces/my`, { headers: getAuthHeaders() });
      setWorkplaces(res.data);
    } catch (e) {
      toast.error('Failed to load workplaces');
    } finally {
      setLoading(false);
    }
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotos(prev => [...prev, reader.result]);
      };
      reader.readAsDataURL(file);
    }
  };

  const removePhoto = (index) => {
    setPhotos(prev => prev.filter((_, i) => i !== index));
  };

  const clearSignature = () => {
    signatureRef.current?.clear();
    setSignatureData('');
  };

  const saveSignature = () => {
    if (signatureRef.current && !signatureRef.current.isEmpty()) {
      setSignatureData(signatureRef.current.toDataURL());
    }
  };

  const handleSubmit = async () => {
    if (!workplaceId) { toast.error('Select a workplace'); return; }
    if (!location) { toast.error('Enter location'); return; }
    if (!hazardType) { toast.error('Select hazard type'); return; }
    if (!description) { toast.error('Enter description'); return; }
    if (!riskLevel) { toast.error('Select risk level'); return; }
    if (!signatureData) { toast.error('Please sign the report'); return; }

    setSubmitting(true);
    try {
      await axios.post(`${API}/hazard-observation`, {
        workplace_id: workplaceId,
        location,
        hazard_type: hazardType,
        description,
        risk_level: riskLevel,
        immediate_action_taken: immediateAction,
        suggested_controls: suggestedControls,
        photos,
        witnesses,
        signature_data: signatureData
      }, { headers: getAuthHeaders() });
      
      toast.success('Hazard observation submitted');
      navigate('/dashboard');
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to submit');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100" data-testid="hazard-observation-page">
      {/* Header */}
      <header className="bg-slate-900 text-white sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/dashboard" className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-500 rounded flex items-center justify-center">
              <Shield className="w-6 h-6 text-slate-900" />
            </div>
            <span className="font-heading text-xl font-bold">SAFE 5</span>
          </Link>
          <Badge className="bg-orange-500 text-white">HAZARD REPORT</Badge>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6">
        <Card className="shadow-lg border-0">
          <CardHeader className="bg-orange-500 text-white rounded-t-lg">
            <CardTitle className="font-heading text-2xl uppercase flex items-center gap-3">
              <AlertTriangle className="w-8 h-8" />
              Report Hazard Observation
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            {/* Workplace & Location */}
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-bold uppercase text-slate-600">Workplace *</Label>
                <Select value={workplaceId} onValueChange={setWorkplaceId}>
                  <SelectTrigger className="mt-1" data-testid="workplace-select"><SelectValue placeholder="Select workplace" /></SelectTrigger>
                  <SelectContent>
                    {workplaces.map(wp => (
                      <SelectItem key={wp.workplace_id} value={wp.workplace_id}>{wp.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm font-bold uppercase text-slate-600">Exact Location *</Label>
                <Input placeholder="e.g., Workshop Bay 3, near compressor" value={location} onChange={(e) => setLocation(e.target.value)} className="mt-1" data-testid="location-input" />
              </div>
            </div>

            {/* Hazard Type */}
            <div>
              <Label className="text-sm font-bold uppercase text-slate-600">Hazard Type *</Label>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mt-2">
                {HAZARD_TYPES.map(ht => {
                  const Icon = ht.icon;
                  const selected = hazardType === ht.id;
                  return (
                    <button key={ht.id} onClick={() => setHazardType(ht.id)} className={`p-3 rounded-lg border-2 text-center transition-all ${selected ? 'border-orange-500 bg-orange-50' : 'border-slate-200 hover:border-orange-300'}`} data-testid={`type-${ht.id}`}>
                      <Icon className={`w-6 h-6 mx-auto ${selected ? 'text-orange-600' : 'text-slate-500'}`} />
                      <p className={`text-xs font-medium mt-1 ${selected ? 'text-orange-700' : 'text-slate-600'}`}>{ht.label}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Description */}
            <div>
              <Label className="text-sm font-bold uppercase text-slate-600">Description *</Label>
              <Textarea placeholder="Describe the hazard in detail..." value={description} onChange={(e) => setDescription(e.target.value)} className="mt-1 min-h-[100px]" data-testid="description-input" />
            </div>

            {/* Risk Level */}
            <div>
              <Label className="text-sm font-bold uppercase text-slate-600">Risk Level *</Label>
              <div className="grid grid-cols-4 gap-2 mt-2">
                {RISK_LEVELS.map(rl => {
                  const selected = riskLevel === rl.id;
                  return (
                    <button key={rl.id} onClick={() => setRiskLevel(rl.id)} className={`p-3 rounded-lg border-2 transition-all ${selected ? `${rl.color} text-white border-transparent` : 'border-slate-200 hover:border-slate-400'}`} data-testid={`risk-${rl.id}`}>
                      <p className="font-bold">{rl.label.toUpperCase()}</p>
                      <p className={`text-xs ${selected ? 'text-white/80' : 'text-slate-500'}`}>{rl.description}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Photos */}
            <div>
              <Label className="text-sm font-bold uppercase text-slate-600">Photos (Evidence)</Label>
              <div className="flex flex-wrap gap-2 mt-2">
                {photos.map((photo, idx) => (
                  <div key={idx} className="relative w-24 h-24">
                    <img src={photo} alt="" className="w-full h-full object-cover rounded-lg" />
                    <button onClick={() => removePhoto(idx)} className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full">
                      <X className="w-4 h-4 mx-auto" />
                    </button>
                  </div>
                ))}
                <label className="w-24 h-24 border-2 border-dashed border-slate-300 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:bg-slate-50">
                  <Camera className="w-6 h-6 text-slate-400" />
                  <span className="text-xs text-slate-500 mt-1">Add Photo</span>
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </label>
              </div>
            </div>

            {/* Actions */}
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-bold uppercase text-slate-600">Immediate Action Taken</Label>
                <Textarea placeholder="What did you do immediately?" value={immediateAction} onChange={(e) => setImmediateAction(e.target.value)} className="mt-1" />
              </div>
              <div>
                <Label className="text-sm font-bold uppercase text-slate-600">Suggested Controls</Label>
                <Textarea placeholder="How should this be fixed?" value={suggestedControls} onChange={(e) => setSuggestedControls(e.target.value)} className="mt-1" />
              </div>
            </div>

            {/* Witnesses */}
            <div>
              <Label className="text-sm font-bold uppercase text-slate-600">Witnesses (if any)</Label>
              <Input placeholder="Names of any witnesses" value={witnesses} onChange={(e) => setWitnesses(e.target.value)} className="mt-1" />
            </div>

            {/* Signature */}
            <div>
              <Label className="text-sm font-bold uppercase text-slate-600">Signature *</Label>
              <p className="text-sm text-slate-500 mb-2">I confirm this report is accurate</p>
              <div className="border-2 border-slate-300 rounded-lg bg-white">
                <SignatureCanvas ref={signatureRef} canvasProps={{ className: 'w-full h-32' }} onEnd={saveSignature} />
              </div>
              <Button variant="outline" size="sm" onClick={clearSignature} className="mt-2">Clear</Button>
            </div>

            {/* Submit */}
            <div className="flex gap-4 pt-4 border-t">
              <Link to="/dashboard" className="flex-1">
                <Button variant="outline" className="w-full">Cancel</Button>
              </Link>
              <Button onClick={handleSubmit} disabled={submitting} className="flex-1 bg-orange-500 hover:bg-orange-600 text-white gap-2">
                {submitting ? 'Submitting...' : 'Submit Report'}<CheckCircle className="w-5 h-5" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
