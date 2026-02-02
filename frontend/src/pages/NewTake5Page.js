import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Card, CardContent } from '../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Badge } from '../components/ui/badge';
import { toast } from 'sonner';
import axios from 'axios';
import SignatureCanvas from 'react-signature-canvas';
import { Shield, ChevronRight, ChevronLeft, Plus, Trash2, Camera, CheckCircle, Building2, MapPin, X } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function NewTake5Page() {
  const { getAuthHeaders } = useAuth();
  const navigate = useNavigate();
  const signatureRef = useRef(null);
  const fileInputRef = useRef(null);

  const [currentStep, setCurrentStep] = useState(1);
  const [workplaces, setWorkplaces] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [workplaceId, setWorkplaceId] = useState('');
  const [taskDescription, setTaskDescription] = useState('');
  const [locationDetail, setLocationDetail] = useState('');
  const [overallRisk, setOverallRisk] = useState('medium');
  const [signatureData, setSignatureData] = useState('');
  const [photoData, setPhotoData] = useState(null);
  const [hazards, setHazards] = useState([{ description: '', risk_level: 'medium', control_measure: '' }]);

  useEffect(() => {
    const fetchWorkplaces = async () => {
      setLoading(true);
      try {
        const response = await axios.get(`${API}/workplaces`, { headers: getAuthHeaders() });
        setWorkplaces(response.data);
      } catch (error) {
        toast.error('Failed to load workplaces');
      } finally {
        setLoading(false);
      }
    };
    fetchWorkplaces();
  }, [getAuthHeaders]);

  const handleHazardChange = (index, field, value) => {
    const newHazards = hazards.slice();
    newHazards[index] = { ...newHazards[index], [field]: value };
    setHazards(newHazards);
  };

  const addHazard = () => {
    setHazards([...hazards, { description: '', risk_level: 'medium', control_measure: '' }]);
  };

  const removeHazard = (index) => {
    if (hazards.length > 1) {
      setHazards(hazards.filter((_, i) => i !== index));
    }
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Photo must be less than 5MB');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => setPhotoData(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const clearSignature = () => {
    if (signatureRef.current) signatureRef.current.clear();
    setSignatureData('');
  };

  const saveSignature = () => {
    if (signatureRef.current && !signatureRef.current.isEmpty()) {
      setSignatureData(signatureRef.current.toDataURL('image/png'));
      toast.success('Signature saved');
    } else {
      toast.error('Please provide a signature');
    }
  };

  const validateStep = (step) => {
    if (step === 1) {
      if (!workplaceId) { toast.error('Please select a workplace'); return false; }
      if (!taskDescription.trim()) { toast.error('Please enter a task description'); return false; }
      if (!locationDetail.trim()) { toast.error('Please enter the location detail'); return false; }
    }
    if (step === 2) {
      const validCount = hazards.filter(h => h.description.trim() && h.control_measure.trim()).length;
      if (validCount === 0) { toast.error('Please add at least one hazard with control measures'); return false; }
    }
    return true;
  };

  const nextStep = () => { if (validateStep(currentStep)) setCurrentStep(currentStep + 1); };
  const prevStep = () => { setCurrentStep(currentStep - 1); };

  const handleSubmit = async () => {
    let sigData = signatureData;
    if (signatureRef.current && !signatureRef.current.isEmpty() && !sigData) {
      sigData = signatureRef.current.toDataURL('image/png');
    }
    if (!sigData) { toast.error('Please sign the Take 5 form'); return; }

    setSubmitting(true);
    try {
      const validHazards = hazards.filter(h => h.description.trim() && h.control_measure.trim());
      const payload = {
        workplace_id: workplaceId,
        task_description: taskDescription,
        location_detail: locationDetail,
        hazards: validHazards,
        overall_risk_rating: overallRisk,
        signature_data: sigData,
        photo_data: photoData
      };
      await axios.post(`${API}/take5`, payload, { headers: getAuthHeaders() });
      toast.success('Take 5 submitted successfully!');
      navigate('/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to submit Take 5');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedWorkplace = workplaces.find(w => w.workplace_id === workplaceId);
  const hazardCount = hazards.filter(h => h.description).length;

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background" data-testid="new-take5-page">
      <header className="bg-slate-900 text-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to="/dashboard" className="flex items-center gap-3">
              <div className="w-10 h-10 bg-amber-500 rounded-sm flex items-center justify-center">
                <Shield className="w-6 h-6 text-slate-900" />
              </div>
              <span className="font-heading text-xl font-bold tracking-tight">TITAN SAFETY</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="font-heading text-4xl font-bold text-slate-900 uppercase tracking-tight" data-testid="new-take5-title">New Take 5</h1>
          <p className="text-slate-600 mt-1">Complete your safety assessment before starting work</p>
        </div>

        <div className="mb-8 flex items-center justify-center">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${currentStep >= 1 ? 'bg-amber-500 text-slate-900' : 'bg-slate-200'}`}>1</div>
          <div className={`w-20 h-1 mx-2 ${currentStep > 1 ? 'bg-emerald-500' : 'bg-slate-200'}`}></div>
          <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${currentStep >= 2 ? 'bg-amber-500 text-slate-900' : 'bg-slate-200'}`}>2</div>
          <div className={`w-20 h-1 mx-2 ${currentStep > 2 ? 'bg-emerald-500' : 'bg-slate-200'}`}></div>
          <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${currentStep >= 3 ? 'bg-amber-500 text-slate-900' : 'bg-slate-200'}`}>3</div>
        </div>

        <Card className="border-slate-200 shadow-lg">
          <CardContent className="p-6">
            {currentStep === 1 && (
              <div className="space-y-6" data-testid="step-1-details">
                <div>
                  <Label className="label-field">Workplace</Label>
                  <Select value={workplaceId} onValueChange={setWorkplaceId}>
                    <SelectTrigger className="input-field" data-testid="workplace-select"><SelectValue placeholder="Select a workplace" /></SelectTrigger>
                    <SelectContent>
                      {workplaces.length === 0 ? (
                        <div className="p-4 text-center text-slate-500">No workplaces configured</div>
                      ) : (
                        workplaces.map((wp) => (
                          <SelectItem key={wp.workplace_id} value={wp.workplace_id}>{wp.name} - {wp.location}</SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="label-field">Task Description</Label>
                  <Textarea placeholder="Describe the task..." value={taskDescription} onChange={(e) => setTaskDescription(e.target.value)} className="input-field min-h-[100px]" data-testid="task-description-input" />
                </div>
                <div>
                  <Label className="label-field">Specific Location</Label>
                  <Input placeholder="e.g., Pit 3, Level 2" value={locationDetail} onChange={(e) => setLocationDetail(e.target.value)} className="input-field" data-testid="location-detail-input" />
                </div>
                <div>
                  <Label className="label-field">Work Area Photo (Optional)</Label>
                  <input type="file" accept="image/*" ref={fileInputRef} onChange={handlePhotoUpload} className="hidden" data-testid="photo-input" />
                  {photoData ? (
                    <div className="relative">
                      <img src={photoData} alt="Work area" className="w-full max-h-64 object-cover rounded-lg border" data-testid="photo-preview" />
                      <Button variant="destructive" size="icon" className="absolute top-2 right-2" onClick={() => setPhotoData(null)} data-testid="remove-photo-button"><X className="w-4 h-4" /></Button>
                    </div>
                  ) : (
                    <Button variant="outline" className="w-full h-24 border-dashed border-2" onClick={() => fileInputRef.current?.click()} data-testid="upload-photo-button">
                      <Camera className="w-8 h-8 mr-2" />Take or upload photo
                    </Button>
                  )}
                </div>
              </div>
            )}

            {currentStep === 2 && (
              <div className="space-y-6" data-testid="step-2-hazards">
                <div className="flex items-center justify-between mb-4">
                  <Label className="label-field mb-0">Hazards Identified</Label>
                  <Button variant="outline" size="sm" onClick={addHazard} data-testid="add-hazard-button"><Plus className="w-4 h-4 mr-1" />Add</Button>
                </div>
                {hazards.map((hazard, index) => (
                  <div key={index} className="p-4 bg-slate-50 rounded-lg border" data-testid={`hazard-item-${index}`}>
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-bold text-slate-700 uppercase text-sm">Hazard #{index + 1}</span>
                      {hazards.length > 1 && (
                        <Button variant="ghost" size="icon" onClick={() => removeHazard(index)} className="h-8 w-8 text-red-500" data-testid={`remove-hazard-${index}`}><Trash2 className="w-4 h-4" /></Button>
                      )}
                    </div>
                    <div className="space-y-3">
                      <Input placeholder="Describe the hazard..." value={hazard.description} onChange={(e) => handleHazardChange(index, 'description', e.target.value)} className="input-field" data-testid={`hazard-description-${index}`} />
                      <Select value={hazard.risk_level} onValueChange={(v) => handleHazardChange(index, 'risk_level', v)}>
                        <SelectTrigger className="input-field" data-testid={`hazard-risk-${index}`}><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="low">Low Risk</SelectItem>
                          <SelectItem value="medium">Medium Risk</SelectItem>
                          <SelectItem value="high">High Risk</SelectItem>
                        </SelectContent>
                      </Select>
                      <Input placeholder="Control measures..." value={hazard.control_measure} onChange={(e) => handleHazardChange(index, 'control_measure', e.target.value)} className="input-field" data-testid={`hazard-control-${index}`} />
                    </div>
                  </div>
                ))}
                <div>
                  <Label className="label-field">Overall Risk Rating</Label>
                  <div className="grid grid-cols-3 gap-3">
                    <button type="button" onClick={() => setOverallRisk('low')} className={`p-4 rounded-lg border-2 ${overallRisk === 'low' ? 'bg-emerald-100 border-emerald-300' : 'border-slate-200'}`} data-testid="overall-risk-low"><span className="font-bold uppercase">Low</span></button>
                    <button type="button" onClick={() => setOverallRisk('medium')} className={`p-4 rounded-lg border-2 ${overallRisk === 'medium' ? 'bg-amber-100 border-amber-300' : 'border-slate-200'}`} data-testid="overall-risk-medium"><span className="font-bold uppercase">Medium</span></button>
                    <button type="button" onClick={() => setOverallRisk('high')} className={`p-4 rounded-lg border-2 ${overallRisk === 'high' ? 'bg-red-100 border-red-300' : 'border-slate-200'}`} data-testid="overall-risk-high"><span className="font-bold uppercase">High</span></button>
                  </div>
                </div>
              </div>
            )}

            {currentStep === 3 && (
              <div className="space-y-6" data-testid="step-3-sign">
                <div>
                  <Label className="label-field">Digital Signature</Label>
                  <p className="text-sm text-slate-500 mb-3">Sign below to confirm your assessment</p>
                  <div className="border-2 border-dashed border-slate-300 rounded-lg p-2 bg-slate-50">
                    <SignatureCanvas ref={signatureRef} canvasProps={{ className: 'signature-canvas w-full', style: { width: '100%', height: '200px' } }} backgroundColor="rgb(248, 250, 252)" data-testid="signature-canvas" />
                  </div>
                  <div className="flex gap-3 mt-3">
                    <Button variant="outline" onClick={clearSignature} className="flex-1" data-testid="clear-signature-button">Clear</Button>
                    <Button onClick={saveSignature} className="flex-1 bg-slate-900 text-white" data-testid="save-signature-button">Save Signature</Button>
                  </div>
                  {signatureData && (
                    <div className="mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-2 text-emerald-700">
                      <CheckCircle className="w-5 h-5" /><span className="font-medium">Signature saved</span>
                    </div>
                  )}
                </div>
                <div className="p-4 bg-slate-50 rounded-lg border">
                  <h3 className="font-heading text-lg font-bold uppercase mb-3">Summary</h3>
                  <p><span className="text-slate-500">Workplace:</span> {selectedWorkplace ? selectedWorkplace.name : '-'}</p>
                  <p><span className="text-slate-500">Task:</span> {taskDescription || '-'}</p>
                  <p><span className="text-slate-500">Location:</span> {locationDetail || '-'}</p>
                  <p><span className="text-slate-500">Hazards:</span> {hazardCount} identified</p>
                  <p><span className="text-slate-500">Risk:</span> <Badge className={overallRisk === 'low' ? 'bg-emerald-100 text-emerald-800' : overallRisk === 'high' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'}>{overallRisk.toUpperCase()}</Badge></p>
                </div>
              </div>
            )}

            <div className="flex justify-between mt-8 pt-6 border-t">
              {currentStep > 1 ? (
                <Button variant="outline" onClick={prevStep} data-testid="prev-step-button"><ChevronLeft className="w-4 h-4 mr-1" />Previous</Button>
              ) : (
                <Link to="/dashboard"><Button variant="outline" data-testid="cancel-button">Cancel</Button></Link>
              )}
              {currentStep < 3 ? (
                <Button onClick={nextStep} className="btn-primary" data-testid="next-step-button">Next<ChevronRight className="w-4 h-4 ml-1" /></Button>
              ) : (
                <Button onClick={handleSubmit} disabled={submitting} className="btn-primary" data-testid="submit-take5-button">{submitting ? 'Submitting...' : 'Submit Take 5'}</Button>
              )}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
