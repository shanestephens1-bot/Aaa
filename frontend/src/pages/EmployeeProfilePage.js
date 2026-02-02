import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { toast } from 'sonner';
import axios from 'axios';
import { Shield, ArrowLeft, User, Mail, Phone, Calendar, ClipboardCheck, AlertTriangle, TrendingUp, Building2, Clock, ChevronRight, LogOut } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function EmployeeProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, logout, getAuthHeaders } = useAuth();
  const [employee, setEmployee] = useState(null);
  const [stats, setStats] = useState(null);
  const [take5s, setTake5s] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEmployeeData();
  }, [id]);

  const fetchEmployeeData = async () => {
    try {
      const [statsRes, take5sRes] = await Promise.all([
        axios.get(`${API}/supervisor/employee/${id}/stats`, { headers: getAuthHeaders() }),
        axios.get(`${API}/take5?worker_id=${id}&limit=20`, { headers: getAuthHeaders() })
      ]);
      
      setStats(statsRes.data);
      setEmployee(statsRes.data.employee);
      setTake5s(take5sRes.data);
    } catch (error) {
      console.error('Failed to fetch employee data:', error);
      toast.error('Failed to load employee data');
    } finally {
      setLoading(false);
    }
  };

  const getRiskColor = (risk) => {
    const colors = {
      low: 'bg-emerald-100 text-emerald-800',
      medium: 'bg-amber-100 text-amber-800',
      high: 'bg-red-100 text-red-800',
      extreme: 'bg-purple-100 text-purple-800'
    };
    return colors[risk] || 'bg-slate-100 text-slate-800';
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-AU', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <div className="text-center">
          <User className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-slate-900">Employee Not Found</h2>
          <Button onClick={() => navigate('/supervisor')} className="mt-4">Back to Dashboard</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100" data-testid="employee-profile-page">
      {/* Header */}
      <header className="bg-slate-900 text-white sticky top-0 z-50 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to="/supervisor" className="flex items-center gap-3">
              <div className="w-10 h-10 bg-amber-500 rounded flex items-center justify-center">
                <Shield className="w-6 h-6 text-slate-900" />
              </div>
              <span className="font-heading text-xl font-bold tracking-tight">TITAN SAFETY</span>
            </Link>
            <div className="flex items-center gap-4">
              <div className="hidden sm:block text-right">
                <p className="text-sm font-medium">{user?.full_name}</p>
                <p className="text-xs text-slate-400 capitalize">{user?.role}</p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => { logout(); toast.success('Logged out'); }} className="text-slate-400 hover:text-white">
                <LogOut className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back Button */}
        <Button variant="ghost" onClick={() => navigate('/supervisor')} className="mb-6 gap-2 text-slate-600 hover:text-slate-900">
          <ArrowLeft className="w-5 h-5" />Back to Supervisor Dashboard
        </Button>

        {/* Employee Header Card */}
        <Card className="mb-8 shadow-lg border-0 overflow-hidden">
          <div className="bg-gradient-to-r from-slate-800 to-slate-900 p-6 text-white">
            <div className="flex items-center gap-6">
              {employee.profile_photo ? (
                <img src={employee.profile_photo} alt={employee.full_name} className="w-24 h-24 rounded-full object-cover border-4 border-amber-500" />
              ) : (
                <div className="w-24 h-24 rounded-full bg-slate-700 flex items-center justify-center border-4 border-amber-500">
                  <User className="w-12 h-12 text-slate-400" />
                </div>
              )}
              <div>
                <h1 className="font-heading text-3xl font-bold uppercase">{employee.full_name}</h1>
                <div className="flex flex-wrap items-center gap-4 mt-2 text-slate-300">
                  <span className="flex items-center gap-2"><Mail className="w-4 h-4" />{employee.email}</span>
                  {employee.phone && <span className="flex items-center gap-2"><Phone className="w-4 h-4" />{employee.phone}</span>}
                  {employee.employee_id && <Badge className="bg-amber-500 text-slate-900">ID: {employee.employee_id}</Badge>}
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card className="bg-white">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold uppercase text-slate-500">Today</p>
                  <p className="text-3xl font-bold text-slate-900">{stats?.today || 0}</p>
                </div>
                <div className="w-12 h-12 bg-emerald-100 rounded-lg flex items-center justify-center">
                  <Calendar className="w-6 h-6 text-emerald-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold uppercase text-slate-500">This Week</p>
                  <p className="text-3xl font-bold text-slate-900">{stats?.week || 0}</p>
                </div>
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold uppercase text-slate-500">This Month</p>
                  <p className="text-3xl font-bold text-slate-900">{stats?.month || 0}</p>
                </div>
                <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center">
                  <ClipboardCheck className="w-6 h-6 text-amber-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold uppercase text-slate-500">All Time</p>
                  <p className="text-3xl font-bold text-slate-900">{stats?.total || 0}</p>
                </div>
                <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center">
                  <ClipboardCheck className="w-6 h-6 text-slate-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Risk Distribution */}
        <Card className="mb-8 bg-white">
          <CardHeader>
            <CardTitle className="font-heading text-lg uppercase flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              Risk Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-4 gap-4">
              <div className="text-center p-4 bg-emerald-50 rounded-lg">
                <p className="text-2xl font-bold text-emerald-600">{stats?.risk_distribution?.low || 0}</p>
                <p className="text-sm font-medium text-emerald-700">Low</p>
              </div>
              <div className="text-center p-4 bg-amber-50 rounded-lg">
                <p className="text-2xl font-bold text-amber-600">{stats?.risk_distribution?.medium || 0}</p>
                <p className="text-sm font-medium text-amber-700">Medium</p>
              </div>
              <div className="text-center p-4 bg-red-50 rounded-lg">
                <p className="text-2xl font-bold text-red-600">{stats?.risk_distribution?.high || 0}</p>
                <p className="text-sm font-medium text-red-700">High</p>
              </div>
              <div className="text-center p-4 bg-purple-50 rounded-lg">
                <p className="text-2xl font-bold text-purple-600">{stats?.risk_distribution?.extreme || 0}</p>
                <p className="text-sm font-medium text-purple-700">Extreme</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Take 5 History */}
        <Card className="bg-white">
          <CardHeader className="border-b">
            <CardTitle className="font-heading text-lg uppercase flex items-center gap-2">
              <ClipboardCheck className="w-5 h-5 text-amber-500" />
              Take 5 History
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {take5s.length === 0 ? (
              <div className="p-8 text-center text-slate-500">
                <ClipboardCheck className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                <p>No Take 5s submitted yet</p>
              </div>
            ) : (
              <div className="divide-y">
                {take5s.map((take5) => (
                  <Link 
                    key={take5.take5_id} 
                    to={`/take5/${take5.take5_id}`}
                    className="flex items-center justify-between p-4 hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center">
                        <Building2 className="w-5 h-5 text-slate-600" />
                      </div>
                      <div>
                        <p className="font-medium text-slate-900">{take5.workplace_name}</p>
                        <p className="text-sm text-slate-500 flex items-center gap-2">
                          <Clock className="w-3 h-3" />
                          {formatDate(take5.created_at)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge className={getRiskColor(take5.overall_risk_rating)}>
                        {take5.overall_risk_rating?.toUpperCase()}
                      </Badge>
                      <Badge variant="outline">{take5.shift}</Badge>
                      <ChevronRight className="w-5 h-5 text-slate-400" />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
