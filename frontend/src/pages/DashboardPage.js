import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { toast } from 'sonner';
import axios from 'axios';
import { Shield, Plus, ClipboardCheck, AlertTriangle, Building2, LogOut, Calendar, ChevronRight, Settings, User, Truck, HelpCircle, History, FileText } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function DashboardPage() {
  const { user, logout, getAuthHeaders } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [recentTake5s, setRecentTake5s] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const headers = getAuthHeaders();
      const [statsRes, summaryRes, take5sRes] = await Promise.all([
        axios.get(`${API}/stats/dashboard`, { headers }),
        axios.get(`${API}/stats/summary`, { headers }),
        axios.get(`${API}/take5/my`, { headers })
      ]);
      setStats({ ...statsRes.data, ...summaryRes.data });
      setRecentTake5s(take5sRes.data.slice(0, 5));
    } catch (error) {
      toast.error('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => { logout(); toast.success('Logged out'); };

  const getRiskBadge = (risk) => {
    const styles = {
      low: 'bg-emerald-100 text-emerald-800',
      medium: 'bg-amber-100 text-amber-800',
      high: 'bg-red-100 text-red-800',
      extreme: 'bg-purple-100 text-purple-800'
    };
    return <Badge className={styles[risk]}>{risk}</Badge>;
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-AU', {
      day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100" data-testid="dashboard-page">
      {/* Header */}
      <header className="bg-slate-900 text-white sticky top-0 z-50 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-500 rounded flex items-center justify-center">
              <Shield className="w-6 h-6 text-slate-900" />
            </div>
            <span className="font-heading text-xl font-bold tracking-tight">SAFE 5</span>
          </div>
          <nav className="hidden md:flex items-center gap-6">
            <Link to="/dashboard" className="text-white font-medium">Dashboard</Link>
            {user?.role === 'supervisor' && <Link to="/supervisor" className="text-slate-400 hover:text-white">Supervisor</Link>}
            <Link to="/workplaces" className="text-slate-400 hover:text-white">Workplaces</Link>
            <Link to="/history" className="text-slate-400 hover:text-white">History</Link>
            <Link to="/help" className="text-slate-400 hover:text-white">Help</Link>
          </nav>
          <div className="flex items-center gap-3">
            <Link to="/settings"><Button variant="ghost" size="icon" className="text-slate-400 hover:text-white"><Settings className="w-5 h-5" /></Button></Link>
            <Link to="/profile"><Button variant="ghost" size="icon" className="text-slate-400 hover:text-white"><User className="w-5 h-5" /></Button></Link>
            <Button variant="ghost" size="icon" onClick={handleLogout} className="text-slate-400 hover:text-white"><LogOut className="w-5 h-5" /></Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        {/* Welcome */}
        <div className="mb-6">
          <h1 className="font-heading text-3xl font-bold text-slate-900 uppercase">Welcome, {user?.full_name?.split(' ')[0]}</h1>
          <p className="text-slate-600">What would you like to do today?</p>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Button onClick={() => navigate('/take5/new')} className="h-24 bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold text-lg flex-col gap-2" data-testid="new-take5-btn">
            <ClipboardCheck className="w-8 h-8" />
            New Take 5 / Good to Go
          </Button>
          <Button onClick={() => navigate('/prestart/new')} className="h-24 bg-blue-500 hover:bg-blue-600 text-white font-bold text-lg flex-col gap-2" data-testid="new-prestart-btn">
            <Truck className="w-8 h-8" />
            New Pre-Start
          </Button>
          <Button onClick={() => navigate('/hazard/new')} className="h-24 bg-orange-500 hover:bg-orange-600 text-white font-bold text-lg flex-col gap-2" data-testid="new-hazard-btn">
            <AlertTriangle className="w-8 h-8" />
            Report Hazard
          </Button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          <Card className="bg-white" data-testid="stat-take5s">
            <CardContent className="pt-4">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">Take 5s</p>
                  <p className="text-3xl font-bold text-slate-900">{stats?.take5s?.total || 0}</p>
                  <p className="text-xs text-emerald-600">+{stats?.take5s?.today || 0} today</p>
                </div>
                <ClipboardCheck className="w-8 h-8 text-amber-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white" data-testid="stat-prestarts">
            <CardContent className="pt-4">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">Pre-Starts</p>
                  <p className="text-3xl font-bold text-slate-900">{stats?.prestarts?.total || 0}</p>
                  <p className="text-xs text-emerald-600">+{stats?.prestarts?.today || 0} today</p>
                </div>
                <Truck className="w-8 h-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white" data-testid="stat-hazards">
            <CardContent className="pt-4">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">Hazards</p>
                  <p className="text-3xl font-bold text-slate-900">{stats?.hazard_observations?.total || 0}</p>
                  <p className="text-xs text-amber-600">{stats?.hazard_observations?.open || 0} open</p>
                </div>
                <AlertTriangle className="w-8 h-8 text-orange-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white" data-testid="stat-sites">
            <CardContent className="pt-4">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">My Sites</p>
                  <p className="text-3xl font-bold text-slate-900">{stats?.workplaces || 0}</p>
                </div>
                <Building2 className="w-8 h-8 text-purple-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white" data-testid="stat-week">
            <CardContent className="pt-4">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">This Week</p>
                  <p className="text-3xl font-bold text-slate-900">{stats?.take5s?.week || 0}</p>
                  <p className="text-xs text-slate-500">Take 5s</p>
                </div>
                <Calendar className="w-8 h-8 text-emerald-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Take 5s */}
        <Card className="bg-white" data-testid="recent-take5s">
          <CardHeader className="border-b flex-row items-center justify-between">
            <CardTitle className="font-heading text-lg uppercase">Recent Take 5s</CardTitle>
            <Link to="/history"><Button variant="ghost" size="sm" className="gap-1">View All<ChevronRight className="w-4 h-4" /></Button></Link>
          </CardHeader>
          <CardContent className="p-0">
            {recentTake5s.length === 0 ? (
              <div className="p-8 text-center text-slate-500">
                <ClipboardCheck className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                <p>No Take 5s yet. Complete your first one!</p>
                <Button onClick={() => navigate('/take5/new')} className="mt-4 bg-amber-500 text-slate-900">New Take 5</Button>
              </div>
            ) : (
              <div className="divide-y">
                {recentTake5s.map((take5) => (
                  <Link key={take5.take5_id} to={`/take5/${take5.take5_id}`} className="flex items-center justify-between p-4 hover:bg-slate-50">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
                        <ClipboardCheck className="w-5 h-5 text-amber-600" />
                      </div>
                      <div>
                        <p className="font-medium text-slate-900">{take5.task_description || 'Take 5 Submission'}</p>
                        <p className="text-sm text-slate-500">{take5.workplace_name}</p>
                        <p className="text-xs text-slate-400">{formatDate(take5.created_at)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {getRiskBadge(take5.overall_risk_rating)}
                      <ChevronRight className="w-5 h-5 text-slate-400" />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Links */}
        <div className="grid md:grid-cols-4 gap-4 mt-6">
          <Link to="/workplaces">
            <Card className="bg-white hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="py-4 flex items-center gap-3">
                <Building2 className="w-6 h-6 text-purple-500" />
                <span className="font-medium">Manage Workplaces</span>
              </CardContent>
            </Card>
          </Link>
          <Link to="/history">
            <Card className="bg-white hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="py-4 flex items-center gap-3">
                <History className="w-6 h-6 text-blue-500" />
                <span className="font-medium">View History</span>
              </CardContent>
            </Card>
          </Link>
          <Link to="/settings">
            <Card className="bg-white hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="py-4 flex items-center gap-3">
                <Settings className="w-6 h-6 text-slate-500" />
                <span className="font-medium">Account Settings</span>
              </CardContent>
            </Card>
          </Link>
          <Link to="/help">
            <Card className="bg-white hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="py-4 flex items-center gap-3">
                <HelpCircle className="w-6 h-6 text-amber-500" />
                <span className="font-medium">Help & Support</span>
              </CardContent>
            </Card>
          </Link>
        </div>
      </main>
    </div>
  );
}
