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
import { 
  Shield, 
  ChevronRight, 
  ChevronLeft,
  Plus,
  Trash2,
  Camera,
  PenTool,
  CheckCircle,
  AlertTriangle,
  Building2,
  MapPin,
  FileText,
  X
} from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const STEPS = [
  { id: 1, title: 'Details', icon: FileText },
  { id: 2, title: 'Hazards', icon: AlertTriangle },
  { id: 3, title: 'Sign', icon: PenTool },
];

export default function NewTake5Page() {
  const { getAuthHeaders } = useAuth();
  const navigate = useNavigate();
  const signatureRef = useRef(null);
  const fileInputRef = useRef(null);

  const [currentStep, setCurrentStep] = useState(1);
  const [workplaces, setWorkplaces] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    workplace_id: '',
    task_description: '',
    location_detail: '',
    hazards: [{ description: '', risk_level: 'medium', control_measure: '' }],
    overall_risk_rating: 'medium',
    signature_data: '',
    photo_data: null
  });

  useEffect(() => {
    fetchWorkplaces();
  }, []);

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

  const handleInputChange = (field, value) => {
    setFormData({ ...formData, [field]: value });
  };

  const handleHazardChange = (index, field, value) => {
    const updatedHazards = [...formData.hazards];
    updatedHazards[index] = { ...updatedHazards[index], [field]: value };
    setFormData({ ...formData, hazards: updatedHazards });
  };

  const addHazard = () => {
    setFormData({
      ...formData,
      hazards: [...formData.hazards, { description: '', risk_level: 'medium', control_measure: '' }]
    });
  };

  const removeHazard = (index) => {
    if (formData.hazards.length > 1) {
      const updatedHazards = formData.hazards.filter((_, i) => i !== index);
      setFormData({ ...formData, hazards: updatedHazards });
    }
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Photo must be less than 5MB');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        setFormData({ ...formData, photo_data: reader.result });
      };
      reader.readAsDataURL(file);
    }
  };

  const clearSignature = () => {
    signatureRef.current?.clear();
    setFormData({ ...formData, signature_data: '' });
  };

  const saveSignature = () => {
    if (signatureRef.current && !signatureRef.current.isEmpty()) {
      const signatureData = signatureRef.current.toDataURL('image/png');
      setFormData({ ...formData, signature_data: signatureData });
      toast.success('Signature saved');
    } else {
      toast.error('Please provide a signature');
    }
  };

  const validateStep = (step) => {
    if (step === 1) {
      if (!formData.workplace_id) {
        toast.error('Please select a workplace');
        return false;
      }
      if (!formData.task_description.trim()) {
        toast.error('Please enter a task description');
        return false;
      }
      if (!formData.location_detail.trim()) {
        toast.error('Please enter the location detail');
        return false;
      }
    }
    if (step === 2) {
      const validHazards = formData.hazards.filter(h => h.description.trim() && h.control_measure.trim());
      if (validHazards.length === 0) {
        toast.error('Please add at least one hazard with control measures');
        return false;
      }
    }
    return true;
  };

  const nextStep = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    setCurrentStep(currentStep - 1);
  };

  const handleSubmit = async () => {
    // Save signature if not saved
    if (signatureRef.current && !signatureRef.current.isEmpty() && !formData.signature_data) {
      formData.signature_data = signatureRef.current.toDataURL('image/png');
    }

    if (!formData.signature_data) {
      toast.error('Please sign the Take 5 form');
      return;
    }

    setSubmitting(true);
    try {
      const validHazards = formData.hazards.filter(h => h.description.trim() && h.control_measure.trim());
      
      const payload = {
        workplace_id: formData.workplace_id,
        task_description: formData.task_description,
        location_detail: formData.location_detail,
        hazards: validHazards,
        overall_risk_rating: formData.overall_risk_rating,
        signature_data: formData.signature_data,
        photo_data: formData.photo_data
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

  const getRiskColor = (risk) => {
    const colors = {
      low: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      medium: 'bg-amber-100 text-amber-800 border-amber-200',
      high: 'bg-red-100 text-red-800 border-red-200'
    };
    return colors[risk];
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background" data-testid="new-take5-page">
      {/* Header */}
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
        {/* Title */}
        <div className="mb-8">
          <h1 className="font-heading text-4xl font-bold text-slate-900 uppercase tracking-tight" data-testid="new-take5-title">
            New Take 5
          </h1>
          <p className="text-slate-600 mt-1">Complete your safety assessment before starting work</p>
        </div>

        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            {STEPS.map((step, index) => (
              <div key={step.id} className="flex items-center">
                <div className={`flex items-center gap-2 ${currentStep >= step.id ? 'text-amber-600' : 'text-slate-400'}`}>
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${
                    currentStep > step.id 
                      ? 'bg-emerald-500 text-white' 
                      : currentStep === step.id 
                        ? 'bg-amber-500 text-slate-900' 
                        : 'bg-slate-200 text-slate-500'
                  }`}>
                    {currentStep > step.id ? <CheckCircle className="w-5 h-5" /> : step.id}
                  </div>
                  <span className="hidden sm:block font-semibold">{step.title}</span>
                </div>
                {index < STEPS.length - 1 && (
                  <div className={`w-16 sm:w-24 h-1 mx-2 rounded ${currentStep > step.id ? 'bg-emerald-500' : 'bg-slate-200'}`} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Step Content */}
        <Card className="border-slate-200 shadow-lg">
          <CardContent className="p-6">
            {/* Step 1: Details */}
            {currentStep === 1 && (
              <div className="space-y-6" data-testid="step-1-details">
                <div>
                  <Label className="label-field">Workplace</Label>
                  <Select 
                    value={formData.workplace_id} 
                    onValueChange={(value) => handleInputChange('workplace_id', value)}
                  >
                    <SelectTrigger className="input-field" data-testid="workplace-select">
                      <SelectValue placeholder="Select a workplace" />
                    </SelectTrigger>
                    <SelectContent>
                      {workplaces.length === 0 ? (
                        <div className="p-4 text-center text-slate-500">
                          <p>No workplaces configured</p>
                          <Link to="/workplaces" className="text-amber-600 hover:underline">
                            Add a workplace first
                          </Link>
                        </div>
                      ) : (
                        workplaces.map((wp) => (
                          <SelectItem key={wp.workplace_id} value={wp.workplace_id}>
                            <div className="flex items-center gap-2">
                              <Building2 className="w-4 h-4 text-slate-500" />
                              {wp.name} - {wp.location}
                            </div>
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="label-field">Task Description</Label>
                  <Textarea
                    placeholder="Describe the task you're about to perform..."
                    value={formData.task_description}
                    onChange={(e) => handleInputChange('task_description', e.target.value)}
                    className="input-field min-h-[100px]"
                    data-testid="task-description-input"
                  />
                </div>

                <div>
                  <Label className="label-field">Specific Location</Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <Input
                      placeholder="e.g., Pit 3, Level 2, Near conveyor belt"
                      value={formData.location_detail}
                      onChange={(e) => handleInputChange('location_detail', e.target.value)}
                      className="input-field pl-10"
                      data-testid="location-detail-input"
                    />
                  </div>
                </div>

                <div>
                  <Label className="label-field">Work Area Photo (Optional)</Label>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    ref={fileInputRef}
                    onChange={handlePhotoUpload}
                    className="hidden"
                    data-testid="photo-input"
                  />
                  {formData.photo_data ? (
                    <div className="relative">
                      <img 
                        src={formData.photo_data} 
                        alt="Work area" 
                        className="w-full max-h-64 object-cover rounded-lg border border-slate-200"
                        data-testid="photo-preview"
                      />
                      <Button
                        variant="destructive"
                        size="icon"
                        className="absolute top-2 right-2"
                        onClick={() => setFormData({ ...formData, photo_data: null })}
                        data-testid="remove-photo-button"
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ) : (
                    <Button
                      variant="outline"
                      className="w-full h-24 border-dashed border-2 hover:border-amber-500 hover:bg-amber-50"
                      onClick={() => fileInputRef.current?.click()}
                      data-testid="upload-photo-button"
                    >
                      <div className="flex flex-col items-center gap-2 text-slate-500">
                        <Camera className="w-8 h-8" />
                        <span>Tap to take photo or upload</span>
                      </div>
                    </Button>
                  )}
                </div>
              </div>
            )}

            {/* Step 2: Hazards */}
            {currentStep === 2 && (
              <div className="space-y-6" data-testid="step-2-hazards">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <Label className="label-field mb-0">Hazards Identified</Label>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={addHazard}
                      className="gap-1"
                      data-testid="add-hazard-button"
                    >
                      <Plus className="w-4 h-4" />
                      Add Hazard
                    </Button>
                  </div>
                  
                  <div className="space-y-4">
                    {formData.hazards.map((hazard, index) => (
                      <div key={index} className="p-4 bg-slate-50 rounded-lg border border-slate-200" data-testid={`hazard-item-${index}`}>
                        <div className="flex items-center justify-between mb-3">
                          <span className="font-heading font-bold text-slate-700 uppercase text-sm">
                            Hazard #{index + 1}
                          </span>
                          {formData.hazards.length > 1 && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => removeHazard(index)}
                              className="h-8 w-8 text-red-500 hover:text-red-700 hover:bg-red-50"
                              data-testid={`remove-hazard-${index}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                        
                        <div className="space-y-3">
                          <Input
                            placeholder="Describe the hazard..."
                            value={hazard.description}
                            onChange={(e) => handleHazardChange(index, 'description', e.target.value)}
                            className="input-field"
                            data-testid={`hazard-description-${index}`}
                          />
                          
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <Select 
                              value={hazard.risk_level} 
                              onValueChange={(value) => handleHazardChange(index, 'risk_level', value)}
                            >
                              <SelectTrigger className="input-field" data-testid={`hazard-risk-${index}`}>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="low">
                                  <Badge className="bg-emerald-100 text-emerald-800">LOW RISK</Badge>
                                </SelectItem>
                                <SelectItem value="medium">
                                  <Badge className="bg-amber-100 text-amber-800">MEDIUM RISK</Badge>
                                </SelectItem>
                                <SelectItem value="high">
                                  <Badge className="bg-red-100 text-red-800">HIGH RISK</Badge>
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          
                          <Input
                            placeholder="Control measures to mitigate this hazard..."
                            value={hazard.control_measure}
                            onChange={(e) => handleHazardChange(index, 'control_measure', e.target.value)}
                            className="input-field"
                            data-testid={`hazard-control-${index}`}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <Label className="label-field">Overall Risk Rating</Label>
                  <div className="grid grid-cols-3 gap-3">
                    {['low', 'medium', 'high'].map((risk) => (
                      <button
                        key={risk}
                        type="button"
                        onClick={() => handleInputChange('overall_risk_rating', risk)}
                        className={`p-4 rounded-lg border-2 transition-all ${
                          formData.overall_risk_rating === risk
                            ? `${getRiskColor(risk)} border-current`
                            : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                        data-testid={`overall-risk-${risk}`}
                      >
                        <span className={`font-bold uppercase ${formData.overall_risk_rating === risk ? '' : 'text-slate-600'}`}>
                          {risk}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Sign */}
            {currentStep === 3 && (
              <div className="space-y-6" data-testid="step-3-sign">
                <div>
                  <Label className="label-field">Digital Signature</Label>
                  <p className="text-sm text-slate-500 mb-3">
                    Sign below to confirm you have completed this Take 5 assessment
                  </p>
                  
                  <div className="border-2 border-dashed border-slate-300 rounded-lg p-2 bg-slate-50">
                    <SignatureCanvas
                      ref={signatureRef}
                      canvasProps={{
                        className: 'signature-canvas w-full',
                        style: { width: '100%', height: '200px' }
                      }}
                      backgroundColor="rgb(248, 250, 252)"
                      data-testid="signature-canvas"
                    />
                  </div>
                  
                  <div className="flex gap-3 mt-3">
                    <Button
                      variant="outline"
                      onClick={clearSignature}
                      className="flex-1"
                      data-testid="clear-signature-button"
                    >
                      Clear
                    </Button>
                    <Button
                      onClick={saveSignature}
                      className="flex-1 bg-slate-900 hover:bg-slate-800 text-white"
                      data-testid="save-signature-button"
                    >
                      Save Signature
                    </Button>
                  </div>
                  
                  {formData.signature_data && (
                    <div className="mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-2 text-emerald-700">
                      <CheckCircle className="w-5 h-5" />
                      <span className="font-medium">Signature saved</span>
                    </div>
                  )}
                </div>

                {/* Summary */}
                <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                  <h3 className="font-heading text-lg font-bold text-slate-900 uppercase mb-3">Summary</h3>
                  <div className="space-y-2 text-sm">
                    <p><span className="text-slate-500">Workplace:</span> {workplaces.find(w => w.workplace_id === formData.workplace_id)?.name || '-'}</p>
                    <p><span className="text-slate-500">Task:</span> {formData.task_description || '-'}</p>
                    <p><span className="text-slate-500">Location:</span> {formData.location_detail || '-'}</p>
                    <p><span className="text-slate-500">Hazards:</span> {formData.hazards.filter(h => h.description).length} identified</p>
                    <p className="flex items-center gap-2">
                      <span className="text-slate-500">Overall Risk:</span>
                      <Badge className={getRiskColor(formData.overall_risk_rating)}>
                        {formData.overall_risk_rating.toUpperCase()}
                      </Badge>
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="flex justify-between mt-8 pt-6 border-t border-slate-200">
              {currentStep > 1 ? (
                <Button
                  variant="outline"
                  onClick={prevStep}
                  className="gap-2"
                  data-testid="prev-step-button"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Previous
                </Button>
              ) : (
                <Link to="/dashboard">
                  <Button variant="outline" data-testid="cancel-button">Cancel</Button>
                </Link>
              )}

              {currentStep < STEPS.length ? (
                <Button
                  onClick={nextStep}
                  className="btn-primary gap-2"
                  data-testid="next-step-button"
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </Button>
              ) : (
                <Button
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="btn-primary gap-2"
                  data-testid="submit-take5-button"
                >
                  {submitting ? 'Submitting...' : 'Submit Take 5'}
                  <CheckCircle className="w-4 h-4" />
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
