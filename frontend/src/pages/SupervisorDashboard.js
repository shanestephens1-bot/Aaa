import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { toast } from 'sonner';
import axios from 'axios';
import { Shield, Users, ClipboardCheck, AlertTriangle, Building2, LogOut, TrendingUp, User, ChevronRight, RefreshCw, Sun, Moon, Sunset, Activity, Target, ExternalLink } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const riskStyles = {
  low: 'bg-emerald-100 text-emerald-800',
  medium: 'bg-amber-100 text-amber-800',
  high: 'bg-red-100 text-red-800',
  extreme: 'bg-purple-100 text-purple-800'
};

function formatDate(dateString) {
  return new Date(dateString).toLocaleTimeString('en-AU', { hour: '2-digit', minute: '2-digit' });
}

function WorkplaceSiteCard({ wp }) {
  return (
    <div className="p-4 bg-slate-50 rounded-lg border">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="font-bold text-slate-900">{wp.name}</h3>
          <p className="text-sm text-slate-500">{wp.location}</p>
          <p className="text-xs text-slate-400 mt-1">{wp.member_count || 0} members</p>
        </div>
        <div className="text-right">
          <p className="text-xs font-bold uppercase text-amber-600">Join Code</p>
          <p className="text-lg font-mono font-bold text-amber-800">{wp.join_code || 'N/A'}</p>
        </div>
      </div>
    </div>
  );
}

function LiveActivityItem({ take5 }) {
  return (
    <Link to={`/take5/${take5.take5_id}`} className="flex items-center gap-4 p-4 hover:bg-slate-50">
      <div className="w-10 h-10 bg-slate-200 rounded-full flex items-center justify-center">
        <User className="w-5 h-5 text-slate-600" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold truncate">{take5.worker_name}</p>
        <p className="text-sm text-slate-500 truncate">{take5.task_description}</p>
      </div>
      <div className="text-right">
        <Badge className={riskStyles[take5.overall_risk_rating]}>{take5.overall_risk_rating}</Badge>
        <p className="text-xs text-slate-500 mt-1">{formatDate(take5.created_at)}</p>
      </div>
    </Link>
  );
}

function WorkerListItem({ employee, isSelected, onSelect }) {
  return (
    <button 
      onClick={() => onSelect(employee)} 
      className={`w-full p-4 text-left hover:bg-slate-50 flex items-center gap-3 ${isSelected ? 'bg-amber-50 border-l-4 border-l-amber-500' : ''}`}
    >
      <div className="w-10 h-10 bg-slate-200 rounded-full flex items-center justify-center overflow-hidden">
        {employee.profile_photo ? (
          <img src={employee.profile_photo} alt="" className="w-full h-full object-cover" />
        ) : (
          <User className="w-5 h-5 text-slate-500" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold truncate">{employee.worker_name}</p>
        <p className="text-xs text-slate-500">{employee.total_take5s} Take 5s</p>
      </div>
      <ChevronRight className="w-5 h-5 text-slate-400" />
    </button>
  );
}

export default function SupervisorDashboard() {
  const { user, logout, getAuthHeaders } = useAuth();
  const navigate = useNavigate();
  const [overview, setOverview] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [workplaces, setWorkplaces] = useState([]);
  const [liveData, setLiveData] = useState(null);
  const [compliance, setCompliance] = useState(null);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [employeeStats, setEmployeeStats] = useState(null);
  const [employeeTake5s, setEmployeeTake5s] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const headers = getAuthHeaders();
      const results = await Promise.all([
        axios.get(`${API}/supervisor/stats/overview`, { headers }),
        axios.get(`${API}/supervisor/employees`, { headers }),
        axios.get(`${API}/supervisor/live`, { headers }),
        axios.get(`${API}/stats/compliance`, { headers }),
        axios.get(`${API}/supervisor/workplaces`, { headers })
      ]);
      setOverview(results[0].data);
      setEmployees(results[1].data);
      setLiveData(results[2].data);
      setCompliance(results[3].data);
      setWorkplaces(results[4].data);
    } catch (e) { 
      toast.error('Failed to load dashboard'); 
    } finally { 
      setLoading(false); 
    }
  };

  const selectEmployee = async (emp) => {
    setSelectedEmployee(emp);
    try {
      const headers = getAuthHeaders();
      const results = await Promise.all([
        axios.get(`${API}/supervisor/employee/${emp.user_id}/stats`, { headers }),
        axios.get(`${API}/take5?worker_id=${emp.user_id}&limit=10`, { headers })
      ]);
      setEmployeeStats(results[0].data);
      setEmployeeTake5s(results[1].data);
    } catch (e) { 
      toast.error('Failed to load employee stats'); 
    }
  };

  const handleLogout = () => {
    logout();
    toast.success('Logged out');
  };

  const currentShift = liveData?.current_shift || 'day';

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100" data-testid="supervisor-dashboard">
      {/* Header */}
      <header className="bg-slate-900 text-white sticky top-0 z-50 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-500 rounded flex items-center justify-center">
              <Shield className="w-6 h-6 text-slate-900" />
            </div>
            <span className="font-heading text-xl font-bold">TITAN SAFETY</span>
            <Badge className="bg-amber-500 text-slate-900">SUPERVISOR</Badge>
          </div>
          <nav className="hidden md:flex items-center gap-6">
            <Link to="/supervisor" className="text-white font-medium">Dashboard</Link>
            <Link to="/dashboard" className="text-slate-400 hover:text-white">Worker View</Link>
            <Link to="/workplaces" className="text-slate-400 hover:text-white">Workplaces</Link>
          </nav>
          <div className="flex items-center gap-4">
            <Badge variant="outline" className="text-white border-slate-700 capitalize">{currentShift} Shift</Badge>
            <Button variant="ghost" size="icon" onClick={handleLogout} className="text-slate-400">
              <LogOut className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        {/* Header Section */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-heading text-3xl font-bold text-slate-900 uppercase">Supervisor Dashboard</h1>
            <p className="text-slate-600">Real-time safety compliance monitoring</p>
          </div>
          <Button onClick={fetchData} variant="outline" className="gap-2">
            <RefreshCw className="w-4 h-4" />Refresh
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
          <Card className="bg-white">
            <CardContent className="pt-4">
              <div className="flex justify-between">
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">Sites</p>
                  <p className="text-3xl font-bold">{workplaces.length}</p>
                </div>
                <Building2 className="w-8 h-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-white">
            <CardContent className="pt-4">
              <div className="flex justify-between">
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">Workers</p>
                  <p className="text-3xl font-bold">{employees.length}</p>
                </div>
                <Users className="w-8 h-8 text-purple-500" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-emerald-50 border-emerald-200">
            <CardContent className="pt-4">
              <div className="flex justify-between">
                <div>
                  <p className="text-xs font-bold uppercase text-emerald-700">Today</p>
                  <p className="text-3xl font-bold text-emerald-700">{overview?.today_take5s || 0}</p>
                </div>
                <Activity className="w-8 h-8 text-emerald-500" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-white">
            <CardContent className="pt-4">
              <div className="flex justify-between">
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">All Time</p>
                  <p className="text-3xl font-bold">{overview?.total_take5s || 0}</p>
                </div>
                <ClipboardCheck className="w-8 h-8 text-amber-500" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-white">
            <CardContent className="pt-4">
              <div className="flex justify-between">
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">Compliance</p>
                  <p className="text-3xl font-bold">{compliance?.compliance_score || 0}%</p>
                </div>
                <Target className="w-8 h-8 text-emerald-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Shift Breakdown */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <Card className={currentShift === 'day' ? 'bg-amber-50 border-amber-300' : 'bg-slate-50'}>
            <CardContent className="pt-4 flex items-center gap-3">
              <Sun className="w-8 h-8 text-amber-500" />
              <div>
                <p className="text-2xl font-bold">{overview?.shift_breakdown?.day || 0}</p>
                <p className="text-sm text-slate-600">Day Shift</p>
              </div>
              {currentShift === 'day' && <Badge className="ml-auto bg-amber-500 text-slate-900">NOW</Badge>}
            </CardContent>
          </Card>
          <Card className={currentShift === 'afternoon' ? 'bg-orange-50 border-orange-300' : 'bg-slate-50'}>
            <CardContent className="pt-4 flex items-center gap-3">
              <Sunset className="w-8 h-8 text-orange-500" />
              <div>
                <p className="text-2xl font-bold">{overview?.shift_breakdown?.afternoon || 0}</p>
                <p className="text-sm text-slate-600">Afternoon</p>
              </div>
              {currentShift === 'afternoon' && <Badge className="ml-auto bg-orange-500 text-white">NOW</Badge>}
            </CardContent>
          </Card>
          <Card className={currentShift === 'night' ? 'bg-indigo-50 border-indigo-300' : 'bg-slate-50'}>
            <CardContent className="pt-4 flex items-center gap-3">
              <Moon className="w-8 h-8 text-indigo-500" />
              <div>
                <p className="text-2xl font-bold">{overview?.shift_breakdown?.night || 0}</p>
                <p className="text-sm text-slate-600">Night Shift</p>
              </div>
              {currentShift === 'night' && <Badge className="ml-auto bg-indigo-500 text-white">NOW</Badge>}
            </CardContent>
          </Card>
        </div>

        {/* My Sites Section */}
        {workplaces.length > 0 && (
          <Card className="mb-6 bg-white">
            <CardHeader className="border-b">
              <CardTitle className="text-lg font-heading uppercase flex items-center gap-2">
                <Building2 className="w-5 h-5 text-amber-500" />
                My Sites & Join Codes
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {workplaces.map(wp => (
                  <WorkplaceSiteCard key={wp.workplace_id} wp={wp} />
                ))}
              </div>
              <Button variant="outline" onClick={() => navigate('/workplaces')} className="mt-4 w-full gap-2">
                <Building2 className="w-4 h-4" />Manage Workplaces
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Live Activity & Risk Overview */}
        <div className="grid lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2 bg-white">
            <CardHeader className="border-b">
              <CardTitle className="text-lg font-heading uppercase flex items-center gap-2">
                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                Live Activity
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 max-h-80 overflow-y-auto">
              {liveData?.today_take5s?.length > 0 ? (
                <div className="divide-y">
                  {liveData.today_take5s.slice(0, 10).map(t => (
                    <LiveActivityItem key={t.take5_id} take5={t} />
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-slate-500">No Take 5s submitted today</div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-white">
            <CardHeader className="border-b">
              <CardTitle className="text-lg font-heading uppercase flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-500" />
                Risk Overview
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 bg-red-500 rounded" />
                <span className="flex-1 text-slate-600">High</span>
                <span className="text-2xl font-bold text-red-600">{overview?.risk_distribution?.high || 0}</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 bg-amber-500 rounded" />
                <span className="flex-1 text-slate-600">Medium</span>
                <span className="text-2xl font-bold text-amber-600">{overview?.risk_distribution?.medium || 0}</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 bg-emerald-500 rounded" />
                <span className="flex-1 text-slate-600">Low</span>
                <span className="text-2xl font-bold text-emerald-600">{overview?.risk_distribution?.low || 0}</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Workers Section */}
        <div className="grid lg:grid-cols-3 gap-6 mt-6">
          <Card className="bg-white">
            <CardHeader className="border-b">
              <CardTitle className="text-lg font-heading uppercase">Workers ({employees.length})</CardTitle>
            </CardHeader>
            <CardContent className="p-0 max-h-96 overflow-y-auto">
              {employees.length > 0 ? (
                <div className="divide-y">
                  {employees.map(e => (
                    <WorkerListItem 
                      key={e.user_id} 
                      employee={e} 
                      isSelected={selectedEmployee?.user_id === e.user_id}
                      onSelect={selectEmployee}
                    />
                  ))}
                </div>
              ) : (
                <div className="p-6 text-center text-slate-500">No workers assigned yet</div>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-2 bg-white">
            <CardHeader className="border-b flex-row items-center justify-between">
              <CardTitle className="text-lg font-heading uppercase">
                {selectedEmployee ? selectedEmployee.worker_name : 'Select Worker'}
              </CardTitle>
              {selectedEmployee && (
                <Button variant="outline" size="sm" onClick={() => navigate(`/employee/${selectedEmployee.user_id}`)} className="gap-2">
                  <ExternalLink className="w-4 h-4" />Full Profile
                </Button>
              )}
            </CardHeader>
            <CardContent className="p-6">
              {selectedEmployee && employeeStats ? (
                <div className="space-y-6">
                  {/* Employee Stats */}
                  <div className="grid grid-cols-4 gap-3">
                    <div className="p-3 rounded-lg text-center bg-slate-50">
                      <p className="text-2xl font-bold">{employeeStats.today || 0}</p>
                      <p className="text-xs text-slate-500 uppercase">Today</p>
                    </div>
                    <div className="p-3 rounded-lg text-center bg-slate-50">
                      <p className="text-2xl font-bold">{employeeStats.week || 0}</p>
                      <p className="text-xs text-slate-500 uppercase">Week</p>
                    </div>
                    <div className="p-3 rounded-lg text-center bg-slate-50">
                      <p className="text-2xl font-bold">{employeeStats.month || 0}</p>
                      <p className="text-xs text-slate-500 uppercase">Month</p>
                    </div>
                    <div className="p-3 rounded-lg text-center bg-amber-50 border border-amber-200">
                      <p className="text-2xl font-bold">{employeeStats.total || 0}</p>
                      <p className="text-xs text-slate-500 uppercase">All Time</p>
                    </div>
                  </div>

                  {/* Risk Distribution */}
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-bold uppercase text-slate-500">Risk:</span>
                    <Badge className="bg-red-100 text-red-800">{employeeStats.risk_distribution?.high || 0} High</Badge>
                    <Badge className="bg-amber-100 text-amber-800">{employeeStats.risk_distribution?.medium || 0} Med</Badge>
                    <Badge className="bg-emerald-100 text-emerald-800">{employeeStats.risk_distribution?.low || 0} Low</Badge>
                  </div>

                  {/* Recent Take 5s */}
                  <div className="border rounded-lg overflow-hidden">
                    <div className="bg-slate-900 text-white px-4 py-2 font-heading uppercase text-sm">Recent Take 5s</div>
                    <div className="max-h-48 overflow-y-auto">
                      {employeeTake5s.length > 0 ? (
                        <div className="divide-y">
                          {employeeTake5s.slice(0, 5).map(t => (
                            <Link key={t.take5_id} to={`/take5/${t.take5_id}`} className="flex items-center justify-between p-3 hover:bg-slate-50">
                              <div>
                                <p className="font-medium text-sm truncate">{t.task_description || 'Take 5 submission'}</p>
                                <p className="text-xs text-slate-500">{t.workplace_name}</p>
                              </div>
                              <Badge className={riskStyles[t.overall_risk_rating]}>{t.overall_risk_rating}</Badge>
                            </Link>
                          ))}
                        </div>
                      ) : (
                        <div className="p-6 text-center text-slate-500">No Take 5s found</div>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center text-slate-500 py-8">
                  <User className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                  <p>Select a worker to view their stats</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
