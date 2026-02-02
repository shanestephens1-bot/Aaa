import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Checkbox } from '../components/ui/checkbox';
import { Badge } from '../components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { toast } from 'sonner';
import axios from 'axios';
import SignatureCanvas from 'react-signature-canvas';
import RiskMatrixModal from '../components/RiskMatrixModal';
import { Shield, ChevronRight, ChevronLeft, Plus, Trash2, Camera, CheckCircle, AlertTriangle, Building2, X, Sun, Cloud, CloudRain, Wind, Thermometer, HardHat, Eye, Footprints, Hand, Ear, ShieldCheck, Grid3X3, Info } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const PPE_ITEMS = [
  { id: 'hard_hat', label: 'Hard Hat', icon: HardHat },
  { id: 'safety_glasses', label: 'Safety Glasses', icon: Eye },
  { id: 'hi_vis', label: 'Hi-Vis Vest', icon: ShieldCheck },
  { id: 'steel_caps', label: 'Steel Cap Boots', icon: Footprints },
  { id: 'gloves', label: 'Gloves', icon: Hand },
  { id: 'ear_protection', label: 'Ear Protection', icon: Ear },
  { id: 'dust_mask', label: 'Dust Mask', icon: Wind },
  { id: 'respirator', label: 'Respirator', icon: Wind },
  { id: 'fall_harness', label: 'Fall Harness', icon: Shield },
  { id: 'face_shield', label: 'Face Shield', icon: Shield },
];

const WEATHER_OPTIONS = [
  { id: 'clear', label: 'Clear', icon: Sun },
  { id: 'cloudy', label: 'Cloudy', icon: Cloud },
  { id: 'rain', label: 'Rain', icon: CloudRain },
  { id: 'windy', label: 'Windy', icon: Wind },
  { id: 'hot', label: 'Hot (>35°C)', icon: Thermometer },
  { id: 'cold', label: 'Cold (<10°C)', icon: Thermometer },
  { id: 'dust', label: 'Dusty', icon: Wind },
];

const SHIFTS = {
  day: { label: 'Day Shift', time: '6AM - 2PM' },
  afternoon: { label: 'Afternoon Shift', time: '2PM - 10PM' },
  night: { label: 'Night Shift', time: '10PM - 6AM' },
};

// Australian Mining 5x5 Risk Matrix
const RISK_MATRIX = {
  likelihood: ['Rare', 'Unlikely', 'Possible', 'Likely', 'Almost Certain'],
  consequence: ['Insignificant', 'Minor', 'Moderate', 'Major', 'Catastrophic'],
  matrix: [
    ['low', 'low', 'low', 'medium', 'medium'],
    ['low', 'low', 'medium', 'medium', 'high'],
    ['low', 'medium', 'medium', 'high', 'high'],
    ['medium', 'medium', 'high', 'high', 'extreme'],
    ['medium', 'high', 'high', 'extreme', 'extreme']
  ],
  colors: {
    low: { bg: 'bg-emerald-500', text: 'text-white' },
    medium: { bg: 'bg-amber-500', text: 'text-slate-900' },
    high: { bg: 'bg-red-500', text: 'text-white' },
    extreme: { bg: 'bg-purple-600', text: 'text-white' }
  }
};

export default function NewTake5Page() {
  const { user, getAuthHeaders } = useAuth();
  const navigate = useNavigate();
  const signatureRef = useRef(null);
  const fileInputRef = useRef(null);

  const [currentStep, setCurrentStep] = useState(1);
  const [workplaces, setWorkplaces] = useState([]);
  const [hazardTemplates, setHazardTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showRiskMatrix, setShowRiskMatrix] = useState(false);

  // Form state
  const [workplaceId, setWorkplaceId] = useState('');
  const [selectedWorkplace, setSelectedWorkplace] = useState(null);
  const [shift, setShift] = useState('');
  const [crewName, setCrewName] = useState('');
  const [taskDescription, setTaskDescription] = useState('');
  const [locationDetail, setLocationDetail] = useState('');
  const [weatherConditions, setWeatherConditions] = useState([]);
  const [ppeWorn, setPpeWorn] = useState([]);
  const [fitForWork, setFitForWork] = useState(true);
  const [hazards, setHazards] = useState([]);
  const [customHazard, setCustomHazard] = useState({ description: '', risk_level: 'medium', control_measure: '' });
  const [overallRisk, setOverallRisk] = useState('medium');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [signatureData, setSignatureData] = useState('');
  const [photoData, setPhotoData] = useState(null);

  useEffect(() => {
    fetchInitialData();
    detectCurrentShift();
  }, []);

  useEffect(() => {
    if (workplaceId && workplaces.length > 0) {
      const wp = workplaces.find(w => w.workplace_id === workplaceId);
      setSelectedWorkplace(wp);
      if (wp?.industry_type) {
        fetchHazardTemplates(wp.industry_type);
      }
    }
  }, [workplaceId, workplaces]);

  const fetchInitialData = async () => {
    try {
      const response = await axios.get(`${API}/workplaces`, { headers: getAuthHeaders() });
      setWorkplaces(response.data);
    } catch (error) {
      toast.error('Failed to load workplaces');
    } finally {
      setLoading(false);
    }
  };

  const fetchHazardTemplates = async (industry) => {
    try {
      const response = await axios.get(`${API}/config/hazard-templates/${industry}`, { headers: getAuthHeaders() });
      setHazardTemplates(response.data);
    } catch (error) {
      console.error('Failed to load templates');
    }
  };

  const detectCurrentShift = () => {
    const hour = new Date().getHours();
    if (hour >= 6 && hour < 14) setShift('day');
    else if (hour >= 14 && hour < 22) setShift('afternoon');
    else setShift('night');
  };

  const toggleWeather = (id) => {
    setWeatherConditions(prev => prev.includes(id) ? prev.filter(w => w !== id) : [...prev, id]);
  };

  const togglePPE = (id) => {
    setPpeWorn(prev => prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]);
  };

  const toggleHazardTemplate = (template) => {
    const exists = hazards.find(h => h.description === template.description);
    if (exists) {
      setHazards(prev => prev.filter(h => h.description !== template.description));
    } else {
      setHazards(prev => [...prev, { ...template, isTemplate: true }]);
    }
  };

  const addCustomHazard = () => {
    if (!customHazard.description.trim() || !customHazard.control_measure.trim()) {
      toast.error('Please fill in hazard description and control measure');
      return;
    }
    setHazards(prev => [...prev, { ...customHazard, isTemplate: false }]);
    setCustomHazard({ description: '', risk_level: 'medium', control_measure: '' });
  };

  const removeHazard = (index) => {
    setHazards(prev => prev.filter((_, i) => i !== index));
  };

  const updateHazardControl = (index, control) => {
    setHazards(prev => prev.map((h, i) => i === index ? { ...h, control_measure: control } : h));
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { toast.error('Photo must be less than 5MB'); return; }
      const reader = new FileReader();
      reader.onload = () => setPhotoData(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const clearSignature = () => {
    if (signatureRef.current) signatureRef.current.clear();
    setSignatureData('');
  };

  const validateStep = (step) => {
    if (step === 1) {
      if (!workplaceId) { toast.error('Select a workplace'); return false; }
      if (!shift) { toast.error('Select your shift'); return false; }
      if (!taskDescription.trim()) { toast.error('Describe your task'); return false; }
      if (!locationDetail.trim()) { toast.error('Enter your location'); return false; }
    }
    if (step === 2) {
      if (ppeWorn.length === 0) { toast.error('Select at least one PPE item'); return false; }
    }
    if (step === 3) {
      if (hazards.length === 0) { toast.error('Identify at least one hazard'); return false; }
      const incomplete = hazards.find(h => !h.control_measure.trim());
      if (incomplete) { toast.error('All hazards must have control measures'); return false; }
    }
    return true;
  };

  const nextStep = () => { if (validateStep(currentStep)) setCurrentStep(currentStep + 1); };
  const prevStep = () => setCurrentStep(currentStep - 1);

  const handleSubmit = async () => {
    let sigData = signatureData;
    if (signatureRef.current && !signatureRef.current.isEmpty() && !sigData) {
      sigData = signatureRef.current.toDataURL('image/png');
    }
    if (!sigData) { toast.error('Please sign the Take 5'); return; }
    if (!fitForWork) { toast.error('You must confirm you are fit for work'); return; }

    setSubmitting(true);
    try {
      const payload = {
        workplace_id: workplaceId,
        task_description: taskDescription,
        location_detail: locationDetail,
        hazards: hazards.map(h => ({ description: h.description, risk_level: h.risk_level, control_measure: h.control_measure })),
        overall_risk_rating: overallRisk,
        signature_data: sigData,
        photo_data: photoData,
        weather_conditions: weatherConditions,
        ppe_worn: ppeWorn,
        shift: shift,
        crew_name: crewName,
        fit_for_work: fitForWork,
        additional_notes: additionalNotes
      };
      await axios.post(`${API}/take5`, payload, { headers: getAuthHeaders() });
      toast.success('Take 5 submitted successfully!');
      navigate('/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to submit');
    } finally {
      setSubmitting(false);
    }
  };

  const getRiskColor = (risk) => {
    if (risk === 'low') return 'bg-emerald-500';
    if (risk === 'high') return 'bg-red-500';
    return 'bg-amber-500';
  };

  const getRiskBg = (risk) => {
    if (risk === 'low') return 'bg-emerald-50 border-emerald-200 text-emerald-800';
    if (risk === 'high') return 'bg-red-50 border-red-200 text-red-800';
    return 'bg-amber-50 border-amber-200 text-amber-800';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const steps = [
    { num: 1, title: 'STOP', desc: 'Task Details' },
    { num: 2, title: 'LOOK', desc: 'Conditions & PPE' },
    { num: 3, title: 'ASSESS', desc: 'Identify Hazards' },
    { num: 4, title: 'MANAGE', desc: 'Sign & Submit' },
  ];

  return (
    <div className="min-h-screen bg-slate-100" data-testid="new-take5-page">
      {/* Header */}
      <header className="bg-slate-900 text-white shadow-lg">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link to="/dashboard" className="flex items-center gap-3">
              <div className="w-10 h-10 bg-amber-500 rounded flex items-center justify-center">
                <Shield className="w-6 h-6 text-slate-900" />
              </div>
              <div>
                <span className="font-heading text-xl font-bold tracking-tight block">TAKE 5</span>
                <span className="text-xs text-slate-400">Safety Assessment</span>
              </div>
            </Link>
            <div className="text-right">
              <p className="text-sm font-medium">{user?.full_name}</p>
              <p className="text-xs text-slate-400">{new Date().toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' })}</p>
            </div>
          </div>
        </div>
      </header>

      {/* Progress Steps - SLAM */}
      <div className="bg-white border-b shadow-sm sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 py-3">
          <div className="flex justify-between">
            {steps.map((step, idx) => (
              <div key={step.num} className="flex items-center">
                <div className={`flex items-center gap-2 ${currentStep >= step.num ? 'text-amber-600' : 'text-slate-400'}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                    currentStep > step.num ? 'bg-emerald-500 text-white' : currentStep === step.num ? 'bg-amber-500 text-slate-900' : 'bg-slate-200'
                  }`}>
                    {currentStep > step.num ? <CheckCircle className="w-5 h-5" /> : step.num}
                  </div>
                  <div className="hidden sm:block">
                    <p className="font-bold text-xs uppercase">{step.title}</p>
                    <p className="text-xs text-slate-500">{step.desc}</p>
                  </div>
                </div>
                {idx < steps.length - 1 && <div className={`w-8 sm:w-16 h-0.5 mx-2 ${currentStep > step.num ? 'bg-emerald-500' : 'bg-slate-200'}`} />}
              </div>
            ))}
          </div>
        </div>
      </div>

      <main className="max-w-4xl mx-auto px-4 py-6">
        {/* STEP 1: STOP - Task Details */}
        {currentStep === 1 && (
          <Card className="shadow-lg border-0" data-testid="step-1">
            <CardHeader className="bg-amber-500 text-slate-900 rounded-t-lg">
              <CardTitle className="font-heading text-2xl uppercase flex items-center gap-3">
                <div className="w-10 h-10 bg-slate-900 rounded-full flex items-center justify-center text-amber-500 font-bold">1</div>
                STOP - Think About Your Task
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-bold uppercase text-slate-600 mb-2 block">Workplace / Site</Label>
                  <Select value={workplaceId} onValueChange={setWorkplaceId}>
                    <SelectTrigger className="h-12 bg-white" data-testid="workplace-select"><SelectValue placeholder="Select workplace" /></SelectTrigger>
                    <SelectContent>
                      {workplaces.map(wp => (
                        <SelectItem key={wp.workplace_id} value={wp.workplace_id}>
                          <div className="flex items-center gap-2"><Building2 className="w-4 h-4" />{wp.name}</div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {workplaces.length === 0 && (
                    <p className="text-sm text-red-500 mt-2">No workplaces. <Link to="/workplaces" className="underline">Add one first</Link></p>
                  )}
                </div>
                <div>
                  <Label className="text-sm font-bold uppercase text-slate-600 mb-2 block">Shift</Label>
                  <Select value={shift} onValueChange={setShift}>
                    <SelectTrigger className="h-12 bg-white" data-testid="shift-select"><SelectValue placeholder="Select shift" /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(SHIFTS).map(([key, val]) => (
                        <SelectItem key={key} value={key}>{val.label} ({val.time})</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-bold uppercase text-slate-600 mb-2 block">Specific Location</Label>
                  <Input placeholder="e.g., Pit 3, Level 2, Bay 4" value={locationDetail} onChange={(e) => setLocationDetail(e.target.value)} className="h-12 bg-white" data-testid="location-input" />
                </div>
                <div>
                  <Label className="text-sm font-bold uppercase text-slate-600 mb-2 block">Crew / Team (Optional)</Label>
                  <Input placeholder="e.g., Alpha Crew, Maintenance" value={crewName} onChange={(e) => setCrewName(e.target.value)} className="h-12 bg-white" data-testid="crew-input" />
                </div>
              </div>

              <div>
                <Label className="text-sm font-bold uppercase text-slate-600 mb-2 block">Task Description</Label>
                <Textarea placeholder="Describe the work you are about to do..." value={taskDescription} onChange={(e) => setTaskDescription(e.target.value)} className="min-h-[100px] bg-white" data-testid="task-input" />
              </div>

              <div>
                <Label className="text-sm font-bold uppercase text-slate-600 mb-2 block">Work Area Photo (Optional)</Label>
                <input type="file" accept="image/*" capture="environment" ref={fileInputRef} onChange={handlePhotoUpload} className="hidden" />
                {photoData ? (
                  <div className="relative inline-block">
                    <img src={photoData} alt="Work area" className="max-h-40 rounded-lg border" />
                    <Button variant="destructive" size="icon" className="absolute -top-2 -right-2 w-6 h-6" onClick={() => setPhotoData(null)}><X className="w-4 h-4" /></Button>
                  </div>
                ) : (
                  <Button variant="outline" className="h-20 w-full border-dashed border-2" onClick={() => fileInputRef.current?.click()} data-testid="photo-button">
                    <Camera className="w-6 h-6 mr-2" />Take Photo
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* STEP 2: LOOK - Conditions & PPE */}
        {currentStep === 2 && (
          <Card className="shadow-lg border-0" data-testid="step-2">
            <CardHeader className="bg-blue-600 text-white rounded-t-lg">
              <CardTitle className="font-heading text-2xl uppercase flex items-center gap-3">
                <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-blue-600 font-bold">2</div>
                LOOK - Check Conditions & PPE
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              {/* Weather Conditions */}
              <div>
                <Label className="text-sm font-bold uppercase text-slate-600 mb-3 block">Weather / Environmental Conditions</Label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {WEATHER_OPTIONS.map(w => {
                    const Icon = w.icon;
                    const selected = weatherConditions.includes(w.id);
                    return (
                      <button key={w.id} type="button" onClick={() => toggleWeather(w.id)} className={`p-3 rounded-lg border-2 transition-all flex flex-col items-center gap-2 ${selected ? 'bg-blue-50 border-blue-500 text-blue-700' : 'bg-white border-slate-200 hover:border-slate-300'}`} data-testid={`weather-${w.id}`}>
                        <Icon className="w-6 h-6" />
                        <span className="text-sm font-medium">{w.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* PPE Checklist */}
              <div>
                <Label className="text-sm font-bold uppercase text-slate-600 mb-3 block">PPE Being Worn <span className="text-red-500">*</span></Label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {PPE_ITEMS.map(item => {
                    const Icon = item.icon;
                    const selected = ppeWorn.includes(item.id);
                    return (
                      <button key={item.id} type="button" onClick={() => togglePPE(item.id)} className={`p-3 rounded-lg border-2 transition-all flex flex-col items-center gap-2 ${selected ? 'bg-emerald-50 border-emerald-500 text-emerald-700' : 'bg-white border-slate-200 hover:border-slate-300'}`} data-testid={`ppe-${item.id}`}>
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${selected ? 'bg-emerald-500 text-white' : 'bg-slate-100'}`}>
                          {selected ? <CheckCircle className="w-5 h-5" /> : <Icon className="w-5 h-5" />}
                        </div>
                        <span className="text-xs font-medium text-center">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-sm text-slate-500 mt-2">{ppeWorn.length} items selected</p>
              </div>

              {/* Fit for Work */}
              <div className={`p-4 rounded-lg border-2 ${fitForWork ? 'bg-emerald-50 border-emerald-300' : 'bg-red-50 border-red-300'}`}>
                <div className="flex items-start gap-3">
                  <Checkbox id="fit-for-work" checked={fitForWork} onCheckedChange={setFitForWork} className="mt-1" data-testid="fit-for-work" />
                  <div>
                    <Label htmlFor="fit-for-work" className="font-bold text-slate-900 cursor-pointer">Fit for Work Declaration</Label>
                    <p className="text-sm text-slate-600 mt-1">I confirm I am physically and mentally fit to perform this work. I am not fatigued, under the influence of alcohol/drugs, or affected by any condition that could impair my ability to work safely.</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* STEP 3: ASSESS - Identify Hazards */}
        {currentStep === 3 && (
          <Card className="shadow-lg border-0" data-testid="step-3">
            <CardHeader className="bg-orange-500 text-white rounded-t-lg">
              <CardTitle className="font-heading text-2xl uppercase flex items-center gap-3">
                <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-orange-500 font-bold">3</div>
                ASSESS - Identify Hazards & Controls
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              {/* Risk Matrix Button */}
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setShowRiskMatrix(true)} 
                className="w-full h-12 gap-2 border-2 border-orange-300 text-orange-700 hover:bg-orange-50"
                data-testid="risk-matrix-btn"
              >
                <Grid3X3 className="w-5 h-5" />
                View Risk Matrix (5x5)
              </Button>

              {/* Hazard Templates */}
              <div>
                <Label className="text-sm font-bold uppercase text-slate-600 mb-3 block">Common Hazards (tap to select)</Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {hazardTemplates.map((template, idx) => {
                    const selected = hazards.find(h => h.description === template.description);
                    return (
                      <button key={idx} type="button" onClick={() => toggleHazardTemplate(template)} className={`p-3 rounded-lg border-2 text-left transition-all ${selected ? 'bg-orange-50 border-orange-400' : 'bg-white border-slate-200 hover:border-orange-300'}`} data-testid={`template-${idx}`}>
                        <div className="flex items-start gap-3">
                          <div className={`w-6 h-6 rounded flex items-center justify-center flex-shrink-0 ${selected ? 'bg-orange-500 text-white' : 'bg-slate-200'}`}>
                            {selected ? <CheckCircle className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                          </div>
                          <div>
                            <p className="font-medium text-sm">{template.description}</p>
                            <Badge className={`mt-1 text-xs ${getRiskBg(template.risk_level)}`}>{template.risk_level}</Badge>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Selected Hazards with editable controls */}
              {hazards.length > 0 && (
                <div>
                  <Label className="text-sm font-bold uppercase text-slate-600 mb-3 block">Selected Hazards & Control Measures</Label>
                  <div className="space-y-3">
                    {hazards.map((hazard, idx) => (
                      <div key={idx} className="p-4 bg-slate-50 rounded-lg border" data-testid={`selected-hazard-${idx}`}>
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <AlertTriangle className={`w-4 h-4 ${hazard.risk_level === 'high' ? 'text-red-500' : hazard.risk_level === 'low' ? 'text-emerald-500' : 'text-amber-500'}`} />
                              <span className="font-medium">{hazard.description}</span>
                              <Badge className={getRiskBg(hazard.risk_level)}>{hazard.risk_level}</Badge>
                            </div>
                            <Input placeholder="Control measure..." value={hazard.control_measure} onChange={(e) => updateHazardControl(idx, e.target.value)} className="bg-white" data-testid={`control-${idx}`} />
                          </div>
                          <Button variant="ghost" size="icon" onClick={() => removeHazard(idx)} className="text-red-500 hover:text-red-700 hover:bg-red-50" data-testid={`remove-${idx}`}>
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Custom/Other Hazard */}
              <div className="p-4 bg-amber-50 rounded-lg border-2 border-dashed border-amber-300">
                <Label className="text-sm font-bold uppercase text-amber-700 mb-3 block">
                  <Plus className="w-4 h-4 inline mr-1" />Add Other Hazard
                </Label>
                <div className="space-y-3">
                  <Input placeholder="Describe the hazard..." value={customHazard.description} onChange={(e) => setCustomHazard({ ...customHazard, description: e.target.value })} className="bg-white" data-testid="custom-hazard-desc" />
                  <div className="grid grid-cols-2 gap-3">
                    <Select value={customHazard.risk_level} onValueChange={(v) => setCustomHazard({ ...customHazard, risk_level: v })}>
                      <SelectTrigger className="bg-white" data-testid="custom-risk-select"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low Risk</SelectItem>
                        <SelectItem value="medium">Medium Risk</SelectItem>
                        <SelectItem value="high">High Risk</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input placeholder="Control measure..." value={customHazard.control_measure} onChange={(e) => setCustomHazard({ ...customHazard, control_measure: e.target.value })} className="bg-white" data-testid="custom-control" />
                  </div>
                  <Button onClick={addCustomHazard} className="w-full bg-amber-500 hover:bg-amber-600 text-slate-900" data-testid="add-custom-btn">
                    <Plus className="w-4 h-4 mr-2" />Add Hazard
                  </Button>
                </div>
              </div>

              {/* Overall Risk */}
              <div>
                <Label className="text-sm font-bold uppercase text-slate-600 mb-3 block">Overall Task Risk Rating</Label>
                <div className="grid grid-cols-3 gap-3">
                  {['low', 'medium', 'high'].map(risk => (
                    <button key={risk} type="button" onClick={() => setOverallRisk(risk)} className={`p-4 rounded-lg border-2 font-bold uppercase transition-all ${overallRisk === risk ? getRiskBg(risk) + ' border-current' : 'bg-white border-slate-200'}`} data-testid={`risk-${risk}`}>
                      {risk}
                    </button>
                  ))}
                </div>
              </div>

              {/* Additional Notes */}
              <div>
                <Label className="text-sm font-bold uppercase text-slate-600 mb-2 block">Additional Notes (Optional)</Label>
                <Textarea placeholder="Any other safety considerations..." value={additionalNotes} onChange={(e) => setAdditionalNotes(e.target.value)} className="bg-white" data-testid="notes-input" />
              </div>
            </CardContent>
          </Card>
        )}

        {/* STEP 4: MANAGE - Sign & Submit */}
        {currentStep === 4 && (
          <Card className="shadow-lg border-0" data-testid="step-4">
            <CardHeader className="bg-emerald-600 text-white rounded-t-lg">
              <CardTitle className="font-heading text-2xl uppercase flex items-center gap-3">
                <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-emerald-600 font-bold">4</div>
                MANAGE - Review & Sign Off
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              {/* Summary */}
              <div className="bg-slate-50 rounded-lg p-4 space-y-3">
                <h3 className="font-heading text-lg uppercase font-bold text-slate-900">Summary</h3>
                <div className="grid sm:grid-cols-2 gap-4 text-sm">
                  <div><span className="text-slate-500">Workplace:</span> <span className="font-medium">{selectedWorkplace?.name || '-'}</span></div>
                  <div><span className="text-slate-500">Shift:</span> <span className="font-medium">{SHIFTS[shift]?.label || '-'}</span></div>
                  <div><span className="text-slate-500">Location:</span> <span className="font-medium">{locationDetail || '-'}</span></div>
                  <div><span className="text-slate-500">Crew:</span> <span className="font-medium">{crewName || 'N/A'}</span></div>
                  <div className="sm:col-span-2"><span className="text-slate-500">Task:</span> <span className="font-medium">{taskDescription || '-'}</span></div>
                  <div><span className="text-slate-500">Weather:</span> <span className="font-medium">{weatherConditions.join(', ') || 'N/A'}</span></div>
                  <div><span className="text-slate-500">PPE:</span> <span className="font-medium">{ppeWorn.length} items</span></div>
                  <div><span className="text-slate-500">Hazards:</span> <span className="font-medium">{hazards.length} identified</span></div>
                  <div><span className="text-slate-500">Risk:</span> <Badge className={getRiskBg(overallRisk)}>{overallRisk.toUpperCase()}</Badge></div>
                  <div><span className="text-slate-500">Fit for Work:</span> <Badge className={fitForWork ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}>{fitForWork ? '✓ Confirmed' : '✗ Not Confirmed'}</Badge></div>
                </div>
              </div>

              {/* Signature */}
              <div>
                <Label className="text-sm font-bold uppercase text-slate-600 mb-3 block">Worker Signature <span className="text-red-500">*</span></Label>
                <div className="border-2 border-dashed border-slate-300 rounded-lg p-2 bg-white">
                  <SignatureCanvas ref={signatureRef} canvasProps={{ className: 'w-full rounded', style: { width: '100%', height: '150px', backgroundColor: '#f8fafc' } }} data-testid="signature-canvas" />
                </div>
                <div className="flex gap-3 mt-3">
                  <Button variant="outline" onClick={clearSignature} className="flex-1" data-testid="clear-sig">Clear</Button>
                  <Button onClick={() => { if (signatureRef.current && !signatureRef.current.isEmpty()) { setSignatureData(signatureRef.current.toDataURL('image/png')); toast.success('Signature saved'); } else { toast.error('Please sign first'); }}} className="flex-1 bg-slate-900 text-white" data-testid="save-sig">Save Signature</Button>
                </div>
                {signatureData && (
                  <div className="mt-3 p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-2 text-emerald-700">
                    <CheckCircle className="w-5 h-5" /><span className="font-medium">Signature saved</span>
                  </div>
                )}
              </div>

              {/* Final Declaration */}
              <div className="p-4 bg-slate-900 text-white rounded-lg">
                <p className="text-sm">By signing this Take 5, I confirm that I have:</p>
                <ul className="text-sm mt-2 space-y-1 text-slate-300">
                  <li>✓ Stopped and thought about the task</li>
                  <li>✓ Looked at the work area and conditions</li>
                  <li>✓ Assessed the hazards and risks</li>
                  <li>✓ Put controls in place to manage risks</li>
                  <li>✓ Confirmed I am fit for work</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Navigation */}
        <div className="flex justify-between mt-6">
          {currentStep > 1 ? (
            <Button variant="outline" onClick={prevStep} className="gap-2 h-12 px-6" data-testid="prev-btn">
              <ChevronLeft className="w-5 h-5" />Previous
            </Button>
          ) : (
            <Link to="/dashboard"><Button variant="outline" className="h-12 px-6" data-testid="cancel-btn">Cancel</Button></Link>
          )}
          
          {currentStep < 4 ? (
            <Button onClick={nextStep} className="bg-amber-500 hover:bg-amber-600 text-slate-900 gap-2 h-12 px-8 font-bold" data-testid="next-btn">
              Next<ChevronRight className="w-5 h-5" />
            </Button>
          ) : (
            <Button onClick={handleSubmit} disabled={submitting} className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2 h-12 px-8 font-bold" data-testid="submit-btn">
              {submitting ? 'Submitting...' : 'Submit Take 5'}<CheckCircle className="w-5 h-5" />
            </Button>
          )}
        </div>
      </main>

      {/* Risk Matrix Modal */}
      <Dialog open={showRiskMatrix} onOpenChange={setShowRiskMatrix}>
        <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-heading text-2xl uppercase flex items-center gap-2">
              <Grid3X3 className="w-6 h-6 text-orange-500" />
              Australian Mining Risk Matrix (5×5)
            </DialogTitle>
          </DialogHeader>
          <div className="mt-4">
            {/* Matrix Legend */}
            <div className="flex flex-wrap gap-3 mb-4">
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

            {/* Risk Matrix Table */}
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
                        <td 
                          key={ci} 
                          className={`p-2 border text-center font-bold uppercase text-xs ${RISK_MATRIX.colors[risk].bg} ${RISK_MATRIX.colors[risk].text}`}
                        >
                          {risk}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Risk Level Descriptions */}
            <div className="mt-6 space-y-3">
              <h4 className="font-bold text-slate-900 uppercase text-sm">Risk Level Actions</h4>
              <div className="grid gap-2">
                <div className="flex items-start gap-3 p-3 bg-emerald-50 rounded-lg border border-emerald-200">
                  <div className="w-4 h-4 rounded bg-emerald-500 mt-0.5 flex-shrink-0"></div>
                  <div>
                    <p className="font-bold text-emerald-800">LOW</p>
                    <p className="text-sm text-emerald-700">Manage by routine procedures. Acceptable risk.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 bg-amber-50 rounded-lg border border-amber-200">
                  <div className="w-4 h-4 rounded bg-amber-500 mt-0.5 flex-shrink-0"></div>
                  <div>
                    <p className="font-bold text-amber-800">MEDIUM</p>
                    <p className="text-sm text-amber-700">Management attention needed. Specify responsibility and implement controls.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 bg-red-50 rounded-lg border border-red-200">
                  <div className="w-4 h-4 rounded bg-red-500 mt-0.5 flex-shrink-0"></div>
                  <div>
                    <p className="font-bold text-red-800">HIGH</p>
                    <p className="text-sm text-red-700">Senior management attention needed. Detailed action plan required.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 bg-purple-50 rounded-lg border border-purple-200">
                  <div className="w-4 h-4 rounded bg-purple-600 mt-0.5 flex-shrink-0"></div>
                  <div>
                    <p className="font-bold text-purple-800">EXTREME</p>
                    <p className="text-sm text-purple-700">Immediate action required. Do NOT proceed until risk is reduced.</p>
                  </div>
                </div>
              </div>
            </div>

            <Button onClick={() => setShowRiskMatrix(false)} className="w-full mt-6 bg-slate-900 text-white">
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
