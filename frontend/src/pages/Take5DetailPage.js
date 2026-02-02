import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { toast } from 'sonner';
import axios from 'axios';
import { 
  Shield, 
  ChevronLeft,
  Calendar,
  User,
  MapPin,
  Building2,
  AlertTriangle,
  CheckCircle,
  Mail
} from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Take5DetailPage() {
  const { id } = useParams();
  const { getAuthHeaders } = useAuth();
  const [take5, setTake5] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTake5();
  }, [id]);

  const fetchTake5 = async () => {
    try {
      const response = await axios.get(`${API}/take5/${id}`, { headers: getAuthHeaders() });
      setTake5(response.data);
    } catch (error) {
      toast.error('Failed to load Take 5 details');
    } finally {
      setLoading(false);
    }
  };

  const getRiskBadge = (risk) => {
    const styles = {
      low: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      medium: 'bg-amber-100 text-amber-800 border-amber-200',
      high: 'bg-red-100 text-red-800 border-red-200'
    };
    return (
      <Badge className={`${styles[risk]} uppercase font-bold px-4 py-1`}>
        {risk} risk
      </Badge>
    );
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-AU', { 
      weekday: 'long',
      day: 'numeric', 
      month: 'long', 
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!take5) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-slate-600 mb-4">Take 5 not found</p>
          <Link to="/dashboard">
            <Button className="btn-primary">Back to Dashboard</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background" data-testid="take5-detail-page">
      {/* Header */}
      <header className="bg-slate-900 text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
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

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back Button */}
        <Link to="/dashboard" className="inline-flex items-center gap-2 text-slate-600 hover:text-amber-600 mb-6" data-testid="back-to-dashboard">
          <ChevronLeft className="w-5 h-5" />
          Back to Dashboard
        </Link>

        {/* Title */}
        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="font-heading text-4xl font-bold text-slate-900 uppercase tracking-tight" data-testid="take5-detail-title">
              Take 5 Report
            </h1>
            <p className="text-slate-600 mt-1 flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              {formatDate(take5.created_at)}
            </p>
          </div>
          {getRiskBadge(take5.overall_risk_rating)}
        </div>

        <div className="grid gap-6">
          {/* Worker & Location Info */}
          <Card className="tactical-border">
            <CardContent className="pt-6">
              <div className="grid sm:grid-cols-2 gap-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center">
                    <User className="w-6 h-6 text-slate-600" />
                  </div>
                  <div>
                    <p className="text-sm font-bold uppercase text-slate-500 tracking-wide">Worker</p>
                    <p className="text-lg font-semibold text-slate-900" data-testid="worker-name">{take5.worker_name}</p>
                    <p className="text-sm text-slate-500">{take5.worker_email}</p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center">
                    <Building2 className="w-6 h-6 text-slate-600" />
                  </div>
                  <div>
                    <p className="text-sm font-bold uppercase text-slate-500 tracking-wide">Workplace</p>
                    <p className="text-lg font-semibold text-slate-900" data-testid="workplace-name">{take5.workplace_name}</p>
                    <p className="text-sm text-slate-500 flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {take5.location_detail}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Task Description */}
          <Card className="border-slate-200">
            <CardHeader>
              <CardTitle className="font-heading text-xl uppercase tracking-tight">Task Description</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-slate-700" data-testid="task-description">{take5.task_description}</p>
            </CardContent>
          </Card>

          {/* Hazards */}
          <Card className="border-slate-200">
            <CardHeader>
              <CardTitle className="font-heading text-xl uppercase tracking-tight flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-500" />
                Hazards Identified ({take5.hazards.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {take5.hazards.map((hazard, index) => (
                  <div key={index} className="p-4 bg-slate-50 rounded-lg border border-slate-200" data-testid={`hazard-detail-${index}`}>
                    <div className="flex items-start justify-between mb-2">
                      <h4 className="font-semibold text-slate-900">{hazard.description}</h4>
                      {getRiskBadge(hazard.risk_level)}
                    </div>
                    <div className="flex items-start gap-2 text-sm text-slate-600">
                      <CheckCircle className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
                      <span><strong>Control:</strong> {hazard.control_measure}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Photo */}
          {take5.photo_data && (
            <Card className="border-slate-200">
              <CardHeader>
                <CardTitle className="font-heading text-xl uppercase tracking-tight">Work Area Photo</CardTitle>
              </CardHeader>
              <CardContent>
                <img 
                  src={take5.photo_data} 
                  alt="Work area" 
                  className="w-full max-h-96 object-contain rounded-lg border border-slate-200"
                  data-testid="take5-photo"
                />
              </CardContent>
            </Card>
          )}

          {/* Signature */}
          <Card className="border-slate-200">
            <CardHeader>
              <CardTitle className="font-heading text-xl uppercase tracking-tight">Worker Signature</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 inline-block">
                <img 
                  src={take5.signature_data} 
                  alt="Worker signature" 
                  className="max-h-24"
                  data-testid="take5-signature"
                />
              </div>
              <p className="text-sm text-slate-500 mt-2">
                Signed by {take5.worker_name} on {formatDate(take5.created_at)}
              </p>
            </CardContent>
          </Card>

          {/* Status */}
          <Card className="border-emerald-200 bg-emerald-50">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-emerald-500 rounded-full flex items-center justify-center">
                  <Mail className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="font-semibold text-emerald-800">Submitted & Emailed</p>
                  <p className="text-sm text-emerald-600">This Take 5 has been sent to supervisors</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
