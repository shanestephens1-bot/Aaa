import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { toast } from 'sonner';
import axios from 'axios';
import { Shield, ChevronLeft, Calendar, User, MapPin, Building2, AlertTriangle, CheckCircle, Mail, Sun, Moon, Sunset, Cloud, CloudRain, Wind, Thermometer, HardHat, Eye, Footprints, Hand, Ear, ShieldCheck } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const SHIFTS = {
  day: { label: 'Day Shift (6AM-2PM)', icon: Sun, color: 'bg-amber-100 text-amber-800' },
  afternoon: { label: 'Afternoon Shift (2PM-10PM)', icon: Sunset, color: 'bg-orange-100 text-orange-800' },
  night: { label: 'Night Shift (10PM-6AM)', icon: Moon, color: 'bg-indigo-100 text-indigo-800' },
};

const PPE_LABELS = {
  hard_hat: 'Hard Hat', safety_glasses: 'Safety Glasses', hi_vis: 'Hi-Vis Vest',
  steel_caps: 'Steel Caps', gloves: 'Gloves', ear_protection: 'Ear Protection',
  dust_mask: 'Dust Mask', respirator: 'Respirator', fall_harness: 'Fall Harness', face_shield: 'Face Shield'
};

const WEATHER_LABELS = {
  clear: 'Clear', cloudy: 'Cloudy', rain: 'Rain', windy: 'Windy',
  hot: 'Hot (>35°C)', cold: 'Cold (<10°C)', dust: 'Dusty', fog: 'Fog', storm: 'Storm'
};

export default function Take5DetailPage() {
  const { id } = useParams();
  const { getAuthHeaders } = useAuth();
  const [take5, setTake5] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTake5 = async () => {
      try {
        const response = await axios.get(`${API}/take5/${id}`, { headers: getAuthHeaders() });
        setTake5(response.data);
      } catch (error) {
        toast.error('Failed to load Take 5');
      } finally {
        setLoading(false);
      }
    };
    fetchTake5();
  }, [id, getAuthHeaders]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!take5) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <div className="text-center">
          <p className="text-slate-600 mb-4">Take 5 not found</p>
          <Link to="/dashboard"><Button className="bg-amber-500 text-slate-900">Back to Dashboard</Button></Link>
        </div>
      </div>
    );
  }

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const riskStyles = { low: 'bg-emerald-100 text-emerald-800', medium: 'bg-amber-100 text-amber-800', high: 'bg-red-100 text-red-800' };
  const shift = SHIFTS[take5.shift] || SHIFTS.day;
  const ShiftIcon = shift.icon;

  return (
    <div className="min-h-screen bg-slate-100" data-testid="take5-detail-page">
      <header className="bg-slate-900 text-white shadow-lg">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link to="/dashboard" className="flex items-center gap-3">
              <div className="w-10 h-10 bg-amber-500 rounded flex items-center justify-center">
                <Shield className="w-6 h-6 text-slate-900" />
              </div>
              <span className="font-heading text-xl font-bold">TITAN SAFETY</span>
            </Link>
            <Badge className={shift.color}><ShiftIcon className="w-4 h-4 mr-1 inline" />{shift.label}</Badge>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6">
        <Link to="/dashboard" className="inline-flex items-center gap-2 text-slate-600 hover:text-amber-600 mb-6">
          <ChevronLeft className="w-5 h-5" />Back to Dashboard
        </Link>

        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="font-heading text-3xl font-bold text-slate-900 uppercase">Take 5 Report</h1>
            <p className="text-slate-600 flex items-center gap-2 mt-1"><Calendar className="w-4 h-4" />{formatDate(take5.created_at)}</p>
          </div>
          <Badge className={`${riskStyles[take5.overall_risk_rating]} px-4 py-2 text-lg font-bold uppercase`}>{take5.overall_risk_rating} Risk</Badge>
        </div>

        <div className="grid gap-6">
          {/* Worker & Location */}
          <Card className="bg-white shadow-sm">
            <CardContent className="pt-6">
              <div className="grid sm:grid-cols-2 gap-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center">
                    <User className="w-6 h-6 text-slate-600" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-500">Worker</p>
                    <p className="text-lg font-semibold text-slate-900">{take5.worker_name}</p>
                    <p className="text-sm text-slate-500">{take5.worker_email}</p>
                    {take5.crew_name && <Badge variant="outline" className="mt-1">{take5.crew_name}</Badge>}
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center">
                    <Building2 className="w-6 h-6 text-slate-600" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-500">Workplace</p>
                    <p className="text-lg font-semibold text-slate-900">{take5.workplace_name}</p>
                    <p className="text-sm text-slate-500 flex items-center gap-1"><MapPin className="w-3 h-3" />{take5.location_detail}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Task */}
          <Card className="bg-white shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="font-heading text-lg uppercase text-slate-900">Task Description</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-slate-700">{take5.task_description}</p>
            </CardContent>
          </Card>

          {/* Conditions & PPE */}
          <div className="grid sm:grid-cols-2 gap-6">
            {/* Weather */}
            <Card className="bg-white shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="font-heading text-lg uppercase text-slate-900">Weather Conditions</CardTitle>
              </CardHeader>
              <CardContent>
                {take5.weather_conditions && take5.weather_conditions.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {take5.weather_conditions.map((w, idx) => (
                      <Badge key={idx} variant="outline" className="text-sm">{WEATHER_LABELS[w] || w}</Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-500 text-sm">Not recorded</p>
                )}
              </CardContent>
            </Card>

            {/* PPE */}
            <Card className="bg-white shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="font-heading text-lg uppercase text-slate-900">PPE Worn</CardTitle>
              </CardHeader>
              <CardContent>
                {take5.ppe_worn && take5.ppe_worn.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {take5.ppe_worn.map((p, idx) => (
                      <Badge key={idx} className="bg-emerald-100 text-emerald-800"><CheckCircle className="w-3 h-3 mr-1 inline" />{PPE_LABELS[p] || p}</Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-500 text-sm">Not recorded</p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Fit for Work */}
          <Card className={`shadow-sm ${take5.fit_for_work ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'}`}>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${take5.fit_for_work ? 'bg-emerald-500' : 'bg-red-500'}`}>
                  <CheckCircle className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className={`font-semibold ${take5.fit_for_work ? 'text-emerald-800' : 'text-red-800'}`}>
                    {take5.fit_for_work ? 'Fit for Work Confirmed' : 'Fit for Work Not Confirmed'}
                  </p>
                  <p className={`text-sm ${take5.fit_for_work ? 'text-emerald-600' : 'text-red-600'}`}>
                    Worker declared they are physically and mentally fit to perform the task
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Hazards */}
          <Card className="bg-white shadow-sm">
            <CardHeader className="pb-2 border-b">
              <CardTitle className="font-heading text-lg uppercase text-slate-900 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-500" />Hazards Identified ({(take5.hazards || []).length})
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="space-y-4">
                {(take5.hazards || []).map((hazard, idx) => (
                  <div key={idx} className="p-4 bg-slate-50 rounded-lg border">
                    <div className="flex items-start justify-between mb-2">
                      <h4 className="font-semibold text-slate-900">{hazard.description}</h4>
                      <Badge className={riskStyles[hazard.risk_level]}>{hazard.risk_level}</Badge>
                    </div>
                    <p className="text-sm text-slate-600 flex items-start gap-2">
                      <CheckCircle className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
                      <span><strong>Control:</strong> {hazard.control_measure}</span>
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Additional Notes */}
          {take5.additional_notes && (
            <Card className="bg-white shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="font-heading text-lg uppercase text-slate-900">Additional Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-slate-700">{take5.additional_notes}</p>
              </CardContent>
            </Card>
          )}

          {/* Photo */}
          {take5.photo_data && (
            <Card className="bg-white shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="font-heading text-lg uppercase text-slate-900">Work Area Photo</CardTitle>
              </CardHeader>
              <CardContent>
                <img src={take5.photo_data} alt="Work area" className="w-full max-h-96 object-contain rounded-lg border" />
              </CardContent>
            </Card>
          )}

          {/* Signature */}
          <Card className="bg-white shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="font-heading text-lg uppercase text-slate-900">Worker Signature</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="bg-slate-50 p-4 rounded-lg border inline-block">
                <img src={take5.signature_data} alt="Signature" className="max-h-24" />
              </div>
              <p className="text-sm text-slate-500 mt-2">
                Signed by {take5.worker_name} on {formatDate(take5.created_at)}
              </p>
            </CardContent>
          </Card>

          {/* Status */}
          <Card className="bg-emerald-50 border-emerald-200 shadow-sm">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-emerald-500 rounded-full flex items-center justify-center">
                  <Mail className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="font-semibold text-emerald-800">Submitted & Emailed to Supervisors</p>
                  <p className="text-sm text-emerald-600">This Take 5 has been recorded and sent for review</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
