import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { toast } from 'sonner';
import axios from 'axios';
import { Shield, ArrowLeft, Truck, CheckCircle, AlertTriangle, Calendar, User, Building2, LogOut } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function PreStartDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, logout, getAuthHeaders } = useAuth();
  const [prestart, setPrestart] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPrestart();
  }, [id]);

  const fetchPrestart = async () => {
    try {
      const res = await axios.get(`${API}/prestarts/${id}`, { headers: getAuthHeaders() });
      setPrestart(res.data);
    } catch (e) {
      toast.error('Failed to load pre-start');
      navigate('/history');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-AU', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!prestart) return null;

  return (
    <div className="min-h-screen bg-slate-100" data-testid="prestart-detail-page">
      <header className="bg-slate-900 text-white sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/dashboard" className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-500 rounded flex items-center justify-center">
              <Shield className="w-6 h-6 text-slate-900" />
            </div>
            <span className="font-heading text-xl font-bold">SAFE 5</span>
          </Link>
          <Button variant="ghost" size="icon" onClick={() => { logout(); toast.success('Logged out'); }} className="text-slate-400">
            <LogOut className="w-5 h-5" />
          </Button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6">
        <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4 gap-2">
          <ArrowLeft className="w-5 h-5" />Back
        </Button>

        {/* Header Card */}
        <Card className={`mb-6 border-0 overflow-hidden ${prestart.fit_for_use ? 'bg-emerald-500' : 'bg-red-500'}`}>
          <CardContent className="p-6 text-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-white/20 rounded-lg flex items-center justify-center">
                  <Truck className="w-10 h-10" />
                </div>
                <div>
                  <h1 className="font-heading text-2xl font-bold uppercase">{prestart.vehicle_label}</h1>
                  <p className="text-white/80">Asset #{prestart.asset_number}</p>
                </div>
              </div>
              <div className="text-right">
                <Badge className={`text-lg px-4 py-2 ${prestart.fit_for_use ? 'bg-white text-emerald-700' : 'bg-white text-red-700'}`}>
                  {prestart.fit_for_use ? 'FIT FOR USE' : 'NOT FIT'}
                </Badge>
                <p className="text-white/80 mt-2 text-sm">{prestart.frequency.toUpperCase()} Inspection</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Details */}
        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-3">
                <User className="w-5 h-5 text-slate-400" />
                <div>
                  <p className="text-sm text-slate-500">Inspected By</p>
                  <p className="font-medium">{prestart.worker_name}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Building2 className="w-5 h-5 text-slate-400" />
                <div>
                  <p className="text-sm text-slate-500">Workplace</p>
                  <p className="font-medium">{prestart.workplace_name}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Calendar className="w-5 h-5 text-slate-400" />
                <div>
                  <p className="text-sm text-slate-500">Date/Time</p>
                  <p className="font-medium">{formatDate(prestart.created_at)}</p>
                </div>
              </div>
              {prestart.odometer_hours && (
                <div className="flex items-center gap-3">
                  <Truck className="w-5 h-5 text-slate-400" />
                  <div>
                    <p className="text-sm text-slate-500">Odometer/Hours</p>
                    <p className="font-medium">{prestart.odometer_hours}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Checklist Results */}
          <Card>
            <CardHeader>
              <CardTitle>Checklist Results</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {prestart.checklist_items?.map((item, idx) => (
                  <div key={idx} className={`flex items-center justify-between p-2 rounded ${item.checked ? 'bg-emerald-50' : item.fault ? 'bg-red-50' : 'bg-slate-50'}`}>
                    <span className="text-sm">{item.id.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</span>
                    {item.checked ? (
                      <CheckCircle className="w-5 h-5 text-emerald-500" />
                    ) : item.fault ? (
                      <AlertTriangle className="w-5 h-5 text-red-500" />
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Faults Section */}
        {prestart.faults_found && (
          <Card className="mt-6 border-red-200 bg-red-50">
            <CardHeader>
              <CardTitle className="text-red-700 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" />Faults Reported
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-red-800 mb-4">{prestart.fault_description}</p>
              {prestart.action_taken && (
                <div className="p-3 bg-white rounded-lg border">
                  <p className="text-sm text-slate-500">Action Taken:</p>
                  <p className="font-medium">{prestart.action_taken}</p>
                </div>
              )}
              {prestart.fault_photos?.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-4">
                  {prestart.fault_photos.map((photo, idx) => (
                    <img key={idx} src={photo} alt="" className="w-24 h-24 object-cover rounded-lg" />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Signature */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Signature</CardTitle>
          </CardHeader>
          <CardContent>
            {prestart.signature_data && (
              <img src={prestart.signature_data} alt="Signature" className="max-h-24 border rounded" />
            )}
            {prestart.additional_notes && (
              <div className="mt-4 p-3 bg-slate-50 rounded">
                <p className="text-sm text-slate-500">Additional Notes:</p>
                <p>{prestart.additional_notes}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
