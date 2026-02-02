import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { toast } from 'sonner';
import axios from 'axios';
import { 
  Shield, 
  Plus, 
  ClipboardCheck, 
  AlertTriangle, 
  Building2, 
  LogOut,
  Calendar,
  User,
  MapPin,
  ChevronRight,
  Settings
} from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function DashboardPage() {
  const { user, logout, getAuthHeaders } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [recentTake5s, setRecentTake5s] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const headers = getAuthHeaders();
      const [statsRes, take5sRes] = await Promise.all([
        axios.get(`${API}/stats/dashboard`, { headers }),
        axios.get(`${API}/take5/my`, { headers })
      ]);
      setStats(statsRes.data);
      setRecentTake5s(take5sRes.data.slice(0, 5));
    } catch (error) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
  };

  const getRiskBadge = (risk) => {
    const styles = {
      low: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      medium: 'bg-amber-100 text-amber-800 border-amber-200',
      high: 'bg-red-100 text-red-800 border-red-200'
    };
    return (
      <Badge className={`${styles[risk]} uppercase font-bold text-xs`} data-testid={`risk-badge-${risk}`}>
        {risk}
      </Badge>
    );
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-AU', { 
      day: 'numeric', 
      month: 'short', 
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

  return (
    <div className="min-h-screen bg-background" data-testid="dashboard-page">
      {/* Header */}
      <header className="bg-slate-900 text-white sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-amber-500 rounded-sm flex items-center justify-center">
                <Shield className="w-6 h-6 text-slate-900" />
              </div>
              <span className="font-heading text-xl font-bold tracking-tight">TITAN SAFETY</span>
            </div>
            <nav className="hidden md:flex items-center gap-6">
              <Link to="/dashboard" className="text-white font-medium hover:text-amber-500 transition-colors" data-testid="nav-dashboard">
                Dashboard
              </Link>
              <Link to="/workplaces" className="text-slate-300 hover:text-amber-500 transition-colors" data-testid="nav-workplaces">
                Workplaces
              </Link>
            </nav>
            <div className="flex items-center gap-4">
              <div className="hidden sm:block text-right">
                <p className="text-sm font-medium">{user?.full_name}</p>
                <p className="text-xs text-slate-400">{user?.email}</p>
              </div>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={handleLogout}
                className="text-slate-300 hover:text-white hover:bg-slate-800"
                data-testid="logout-button"
              >
                <LogOut className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="font-heading text-4xl font-bold text-slate-900 uppercase tracking-tight" data-testid="dashboard-title">
            Dashboard
          </h1>
          <p className="text-slate-600 mt-1">Welcome back, {user?.full_name}</p>
        </div>

        {/* Quick Action */}
        <div className="mb-8">
          <Button 
            onClick={() => navigate('/take5/new')}
            className="btn-primary h-14 px-8 text-lg gap-3"
            data-testid="new-take5-button"
          >
            <Plus className="w-6 h-6" />
            New Take 5
          </Button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card className="tactical-border" data-testid="stat-my-take5s">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-bold uppercase text-slate-500 tracking-wide">My Take 5s</p>
                  <p className="text-4xl font-bold text-slate-900 font-heading mt-2">{stats?.my_take5s || 0}</p>
                </div>
                <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center">
                  <ClipboardCheck className="w-6 h-6 text-amber-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="tactical-border" data-testid="stat-today-take5s">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-bold uppercase text-slate-500 tracking-wide">Today's Total</p>
                  <p className="text-4xl font-bold text-slate-900 font-heading mt-2">{stats?.today_take5s || 0}</p>
                </div>
                <div className="w-12 h-12 bg-emerald-100 rounded-lg flex items-center justify-center">
                  <Calendar className="w-6 h-6 text-emerald-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="tactical-border" data-testid="stat-workplaces">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-bold uppercase text-slate-500 tracking-wide">Workplaces</p>
                  <p className="text-4xl font-bold text-slate-900 font-heading mt-2">{stats?.workplace_count || 0}</p>
                </div>
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Building2 className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="tactical-border" data-testid="stat-high-risk">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-bold uppercase text-slate-500 tracking-wide">High Risk</p>
                  <p className="text-4xl font-bold text-red-600 font-heading mt-2">{stats?.risk_distribution?.high || 0}</p>
                </div>
                <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Take 5s */}
        <Card className="border-slate-200" data-testid="recent-take5s-card">
          <CardHeader className="border-b border-slate-200">
            <CardTitle className="font-heading text-2xl uppercase tracking-tight flex items-center gap-3">
              <ClipboardCheck className="w-6 h-6 text-amber-500" />
              Recent Take 5s
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {recentTake5s.length === 0 ? (
              <div className="p-8 text-center">
                <ClipboardCheck className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600 mb-4">No Take 5s completed yet</p>
                <Button onClick={() => navigate('/take5/new')} className="btn-primary" data-testid="empty-state-new-take5">
                  Complete Your First Take 5
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentTake5s.map((take5) => (
                  <Link 
                    key={take5.take5_id} 
                    to={`/take5/${take5.take5_id}`}
                    className="flex items-center justify-between p-4 hover:bg-slate-50 transition-colors group"
                    data-testid={`take5-item-${take5.take5_id}`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center group-hover:bg-amber-100 transition-colors">
                        <ClipboardCheck className="w-5 h-5 text-slate-600 group-hover:text-amber-600" />
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900">{take5.task_description}</p>
                        <div className="flex items-center gap-3 text-sm text-slate-500 mt-1">
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {take5.workplace_name}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {formatDate(take5.created_at)}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {getRiskBadge(take5.overall_risk_rating)}
                      <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-amber-500 transition-colors" />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Links */}
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Link to="/workplaces" data-testid="manage-workplaces-link">
            <Card className="hover:border-amber-500 hover:shadow-md transition-all cursor-pointer h-full">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center">
                    <Settings className="w-6 h-6 text-slate-600" />
                  </div>
                  <div>
                    <p className="font-heading text-lg font-bold text-slate-900 uppercase">Manage Workplaces</p>
                    <p className="text-sm text-slate-500">Configure supervisor emails and locations</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
          <Link to="/take5/new" data-testid="start-take5-link">
            <Card className="hover:border-amber-500 hover:shadow-md transition-all cursor-pointer h-full bg-amber-50 border-amber-200">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-amber-500 rounded-lg flex items-center justify-center">
                    <Plus className="w-6 h-6 text-slate-900" />
                  </div>
                  <div>
                    <p className="font-heading text-lg font-bold text-slate-900 uppercase">Start Take 5</p>
                    <p className="text-sm text-slate-600">Begin a new safety assessment</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>
      </main>
    </div>
  );
}
