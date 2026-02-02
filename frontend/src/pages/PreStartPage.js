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
import { toast } from 'sonner';
import axios from 'axios';
import SignatureCanvas from 'react-signature-canvas';
import { Shield, ChevronRight, ChevronLeft, Camera, CheckCircle, AlertTriangle, Truck, X, Upload } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function PreStartPage() {
  const { user, getAuthHeaders } = useAuth();
  const navigate = useNavigate();
  const signatureRef = useRef(null);
  const fileInputRef = useRef(null);

  const [step, setStep] = useState(1);
  const [workplaces, setWorkplaces] = useState([]);
  const [vehicleTypes, setVehicleTypes] = useState({});
  const [checklist, setChecklist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Form state
  const [workplaceId, setWorkplaceId] = useState('');
  const [vehicleType, setVehicleType] = useState('');
  const [assetNumber, setAssetNumber] = useState('');
  const [frequency, setFrequency] = useState('daily');
  const [odometerHours, setOdometerHours] = useState('');
  const [checklistItems, setChecklistItems] = useState([]);
  const [faultsFound, setFaultsFound] = useState(false);
  const [faultDescription, setFaultDescription] = useState('');
  const [faultPhotos, setFaultPhotos] = useState([]);
  const [actionTaken, setActionTaken] = useState('');
  const [fitForUse, setFitForUse] = useState(true);
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [signatureData, setSignatureData] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (vehicleType) {
      fetchChecklist(vehicleType);
    }
  }, [vehicleType]);

  const fetchData = async () => {
    try {
      const [wpRes, vtRes] = await Promise.all([
        axios.get(`${API}/workplaces/my`, { headers: getAuthHeaders() }),
        axios.get(`${API}/config/vehicle-types`, { headers: getAuthHeaders() })
      ]);
      setWorkplaces(wpRes.data);
      setVehicleTypes(vtRes.data);
    } catch (e) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const fetchChecklist = async (vt) => {
    try {
      const res = await axios.get(`${API}/config/prestart-checklist/${vt}`, { headers: getAuthHeaders() });
      setChecklist(res.data.checklist);
      setChecklistItems(res.data.checklist.map(item => ({ id: item.id, checked: false, fault: null, photo: null })));
    } catch (e) {
      console.error('Failed to load checklist');
    }
  };

  const toggleCheckItem = (id) => {
    setChecklistItems(prev => prev.map(item => 
      item.id === id ? { ...item, checked: !item.checked } : item
    ));
  };

  const setItemFault = (id, fault) => {
    setChecklistItems(prev => prev.map(item => 
      item.id === id ? { ...item, fault } : item
    ));
    if (fault) setFaultsFound(true);
  };

  const handleFaultPhotoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFaultPhotos(prev => [...prev, reader.result]);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeFaultPhoto = (index) => {
    setFaultPhotos(prev => prev.filter((_, i) => i !== index));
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
    if (!vehicleType) { toast.error('Select a vehicle type'); return; }
    if (!assetNumber) { toast.error('Enter asset number'); return; }
    if (!signatureData) { toast.error('Please sign the pre-start'); return; }

    setSubmitting(true);
    try {
      await axios.post(`${API}/prestart`, {
        workplace_id: workplaceId,
        vehicle_type: vehicleType,
        asset_number: assetNumber,
        frequency,
        odometer_hours: odometerHours,
        checklist_items: checklistItems,
        faults_found: faultsFound,
        fault_description: faultDescription,
        fault_photos: faultPhotos,
        action_taken: actionTaken,
        fit_for_use: fitForUse,
        signature_data: signatureData,
        additional_notes: additionalNotes
      }, { headers: getAuthHeaders() });
      
      toast.success('Pre-start submitted successfully');
      navigate('/dashboard');
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to submit');
    } finally {
      setSubmitting(false);
    }
  };

  const allItemsChecked = checklistItems.every(item => item.checked);
  const hasUncheckedWithFaults = checklistItems.some(item => !item.checked && item.fault);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100" data-testid="prestart-page">
      {/* Header */}
      <header className="bg-slate-900 text-white sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/dashboard" className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-500 rounded flex items-center justify-center">
              <Shield className="w-6 h-6 text-slate-900" />
            </div>
            <span className="font-heading text-xl font-bold">SAFE 5</span>
          </Link>
          <Badge className="bg-blue-500 text-white">PRE-START</Badge>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6">
        {/* Progress */}
        <div className="flex items-center justify-center gap-2 mb-6">
          {[1, 2, 3].map(s => (
            <div key={s} className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${step >= s ? 'bg-blue-500 text-white' : 'bg-slate-300 text-slate-600'}`}>
              {s}
            </div>
          ))}
        </div>

        {/* Step 1: Vehicle Selection */}
        {step === 1 && (
          <Card className="shadow-lg border-0">
            <CardHeader className="bg-blue-500 text-white rounded-t-lg">
              <CardTitle className="font-heading text-2xl uppercase flex items-center gap-3">
                <Truck className="w-8 h-8" />
                Step 1: Select Vehicle
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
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
                {workplaces.length === 0 && (
                  <p className="text-sm text-red-500 mt-1">No workplaces assigned. <Link to="/workplaces" className="underline">Join a workplace first</Link></p>
                )}
              </div>

              <div>
                <Label className="text-sm font-bold uppercase text-slate-600">Vehicle Type *</Label>
                <Select value={vehicleType} onValueChange={setVehicleType}>
                  <SelectTrigger className="mt-1" data-testid="vehicle-select"><SelectValue placeholder="Select vehicle type" /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(vehicleTypes).map(([key, vt]) => (
                      <SelectItem key={key} value={key}>{vt.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-bold uppercase text-slate-600">Asset/Fleet Number *</Label>
                  <Input placeholder="e.g., LV-001" value={assetNumber} onChange={(e) => setAssetNumber(e.target.value)} className="mt-1" data-testid="asset-input" />
                </div>
                <div>
                  <Label className="text-sm font-bold uppercase text-slate-600">Odometer/Hours</Label>
                  <Input placeholder="e.g., 12500 km" value={odometerHours} onChange={(e) => setOdometerHours(e.target.value)} className="mt-1" />
                </div>
              </div>

              <div>
                <Label className="text-sm font-bold uppercase text-slate-600">Inspection Type *</Label>
                <div className="flex gap-4 mt-2">
                  <button onClick={() => setFrequency('daily')} className={`flex-1 p-4 rounded-lg border-2 transition-all ${frequency === 'daily' ? 'border-blue-500 bg-blue-50' : 'border-slate-200'}`}>
                    <p className="font-bold">DAILY</p>
                    <p className="text-sm text-slate-500">Before each shift</p>
                  </button>
                  <button onClick={() => setFrequency('weekly')} className={`flex-1 p-4 rounded-lg border-2 transition-all ${frequency === 'weekly' ? 'border-blue-500 bg-blue-50' : 'border-slate-200'}`}>
                    <p className="font-bold">WEEKLY</p>
                    <p className="text-sm text-slate-500">Detailed inspection</p>
                  </button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 2: Checklist */}
        {step === 2 && (
          <Card className="shadow-lg border-0">
            <CardHeader className="bg-blue-500 text-white rounded-t-lg">
              <CardTitle className="font-heading text-2xl uppercase">
                Step 2: Inspection Checklist
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <p className="text-sm text-slate-600 mb-4">Check each item. If a fault is found, enter details.</p>
              <div className="space-y-3">
                {checklist.map((item, idx) => {
                  const checkItem = checklistItems.find(ci => ci.id === item.id);
                  return (
                    <div key={item.id} className={`p-4 rounded-lg border-2 ${checkItem?.checked ? 'border-emerald-400 bg-emerald-50' : checkItem?.fault ? 'border-red-400 bg-red-50' : 'border-slate-200'}`}>
                      <div className="flex items-center gap-3">
                        <Checkbox 
                          checked={checkItem?.checked || false} 
                          onCheckedChange={() => toggleCheckItem(item.id)}
                          className="w-6 h-6"
                          data-testid={`check-${item.id}`}
                        />
                        <span className={`flex-1 font-medium ${checkItem?.checked ? 'text-emerald-700' : ''}`}>{item.label}</span>
                        {checkItem?.checked && <CheckCircle className="w-5 h-5 text-emerald-500" />}
                        {checkItem?.fault && <AlertTriangle className="w-5 h-5 text-red-500" />}
                      </div>
                      {!checkItem?.checked && (
                        <div className="mt-2 ml-9">
                          <Input 
                            placeholder="Describe fault if any..." 
                            value={checkItem?.fault || ''} 
                            onChange={(e) => setItemFault(item.id, e.target.value)}
                            className="text-sm"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Fault Photos */}
              {faultsFound && (
                <div className="mt-6 p-4 bg-red-50 rounded-lg border border-red-200">
                  <Label className="text-sm font-bold uppercase text-red-700">Upload Fault Photos</Label>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {faultPhotos.map((photo, idx) => (
                      <div key={idx} className="relative w-20 h-20">
                        <img src={photo} alt="" className="w-full h-full object-cover rounded" />
                        <button onClick={() => removeFaultPhoto(idx)} className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full">
                          <X className="w-4 h-4 mx-auto" />
                        </button>
                      </div>
                    ))}
                    <label className="w-20 h-20 border-2 border-dashed border-red-300 rounded flex items-center justify-center cursor-pointer hover:bg-red-100">
                      <Camera className="w-6 h-6 text-red-400" />
                      <input type="file" accept="image/*" onChange={handleFaultPhotoUpload} className="hidden" />
                    </label>
                  </div>
                  <Textarea 
                    placeholder="Describe all faults in detail..." 
                    value={faultDescription}
                    onChange={(e) => setFaultDescription(e.target.value)}
                    className="mt-3"
                  />
                  <Input
                    placeholder="Action taken..."
                    value={actionTaken}
                    onChange={(e) => setActionTaken(e.target.value)}
                    className="mt-2"
                  />
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Step 3: Sign Off */}
        {step === 3 && (
          <Card className="shadow-lg border-0">
            <CardHeader className="bg-blue-500 text-white rounded-t-lg">
              <CardTitle className="font-heading text-2xl uppercase">
                Step 3: Declaration & Sign Off
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              {/* Summary */}
              <div className="p-4 bg-slate-50 rounded-lg">
                <h3 className="font-bold uppercase text-slate-700 mb-2">Summary</h3>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div><span className="text-slate-500">Vehicle:</span> <span className="font-medium">{vehicleTypes[vehicleType]?.label}</span></div>
                  <div><span className="text-slate-500">Asset #:</span> <span className="font-medium">{assetNumber}</span></div>
                  <div><span className="text-slate-500">Type:</span> <span className="font-medium">{frequency.toUpperCase()}</span></div>
                  <div><span className="text-slate-500">Items Checked:</span> <span className="font-medium">{checklistItems.filter(i => i.checked).length}/{checklistItems.length}</span></div>
                </div>
              </div>

              {/* Fit for Use */}
              <div className={`p-4 rounded-lg border-2 ${fitForUse ? 'border-emerald-400 bg-emerald-50' : 'border-red-400 bg-red-50'}`}>
                <Label className="text-sm font-bold uppercase">Vehicle Status</Label>
                <div className="flex gap-4 mt-2">
                  <button onClick={() => setFitForUse(true)} className={`flex-1 p-3 rounded-lg border-2 ${fitForUse ? 'border-emerald-500 bg-emerald-100' : 'border-slate-200'}`}>
                    <CheckCircle className={`w-6 h-6 mx-auto ${fitForUse ? 'text-emerald-600' : 'text-slate-400'}`} />
                    <p className="font-bold mt-1">FIT FOR USE</p>
                  </button>
                  <button onClick={() => setFitForUse(false)} className={`flex-1 p-3 rounded-lg border-2 ${!fitForUse ? 'border-red-500 bg-red-100' : 'border-slate-200'}`}>
                    <AlertTriangle className={`w-6 h-6 mx-auto ${!fitForUse ? 'text-red-600' : 'text-slate-400'}`} />
                    <p className="font-bold mt-1">NOT FIT</p>
                  </button>
                </div>
              </div>

              {/* Additional Notes */}
              <div>
                <Label className="text-sm font-bold uppercase text-slate-600">Additional Notes</Label>
                <Textarea placeholder="Any other comments..." value={additionalNotes} onChange={(e) => setAdditionalNotes(e.target.value)} className="mt-1" />
              </div>

              {/* Signature */}
              <div>
                <Label className="text-sm font-bold uppercase text-slate-600">Signature *</Label>
                <div className="mt-1 border-2 border-slate-300 rounded-lg bg-white">
                  <SignatureCanvas ref={signatureRef} canvasProps={{ className: 'w-full h-32' }} onEnd={saveSignature} />
                </div>
                <Button variant="outline" size="sm" onClick={clearSignature} className="mt-2">Clear</Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Navigation */}
        <div className="flex justify-between mt-6">
          {step > 1 ? (
            <Button variant="outline" onClick={() => setStep(s => s - 1)} className="gap-2">
              <ChevronLeft className="w-5 h-5" />Previous
            </Button>
          ) : (
            <Link to="/dashboard"><Button variant="outline">Cancel</Button></Link>
          )}
          
          {step < 3 ? (
            <Button onClick={() => setStep(s => s + 1)} className="bg-blue-500 hover:bg-blue-600 text-white gap-2" disabled={step === 1 && (!workplaceId || !vehicleType || !assetNumber)}>
              Next<ChevronRight className="w-5 h-5" />
            </Button>
          ) : (
            <Button onClick={handleSubmit} disabled={submitting || !signatureData} className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2">
              {submitting ? 'Submitting...' : 'Submit Pre-Start'}<CheckCircle className="w-5 h-5" />
            </Button>
          )}
        </div>
      </main>
    </div>
  );
}
