import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { toast } from 'sonner';
import axios from 'axios';
import { Shield, Users, ClipboardCheck, AlertTriangle, Building2, LogOut, Calendar, TrendingUp, User, ChevronRight, RefreshCw } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function SupervisorDashboard() {
  const { user, logout, getAuthHeaders } = useAuth();
  const [overview, setOverview] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [liveData, setLiveData] = useState(null);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [employeeStats, setEmployeeStats] = useState(null);
  const [employeeTake5s, setEmployeeTake5s] = useState([]);
  const [period, setPeriod] = useState('today');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchLiveData, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      const headers = getAuthHeaders();
      const [overviewRes, employeesRes, liveRes] = await Promise.all([
        axios.get(`${API}/supervisor/stats/overview`, { headers }),
        axios.get(`${API}/supervisor/employees`, { headers }),
        axios.get(`${API}/supervisor/live`, { headers })
      ]);
      setOverview(overviewRes.data);
      setEmployees(employeesRes.data);
      setLiveData(liveRes.data);
    } catch (error) {
      toast.error('Failed to load supervisor data');
    } finally {
      setLoading(false);
    }
  };

  const fetchLiveData = async () => {
    try {
      const response = await axios.get(`${API}/supervisor/live`, { headers: getAuthHeaders() });
      setLiveData(response.data);
    } catch (error) {
      console.error('Failed to refresh live data');
    }
  };

  const selectEmployee = async (emp) => {
    setSelectedEmployee(emp);
    try {
      const headers = getAuthHeaders();
      const [statsRes, take5sRes] = await Promise.all([
        axios.get(`${API}/supervisor/employee/${emp.user_id}/stats`, { headers }),
        axios.get(`${API}/supervisor/employee/${emp.user_id}/take5s?period=${period}`, { headers })
      ]);
      setEmployeeStats(statsRes.data);
      setEmployeeTake5s(take5sRes.data);
    } catch (error) {
      toast.error('Failed to load employee data');
    }
  };

  const changePeriod = async (newPeriod) => {
    setPeriod(newPeriod);
    if (selectedEmployee) {
      try {
        const response = await axios.get(`${API}/supervisor/employee/${selectedEmployee.user_id}/take5s?period=${newPeriod}`, { headers: getAuthHeaders() });
        setEmployeeTake5s(response.data);
      } catch (error) {
        toast.error('Failed to load Take 5s');
      }
    }
  };

  const handleLogout = () => { logout(); toast.success('Logged out'); };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  };

  const riskStyles = {
    low: 'bg-emerald-100 text-emerald-800',
    medium: 'bg-amber-100 text-amber-800',
    high: 'bg-red-100 text-red-800'
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background" data-testid="supervisor-dashboard">
      <header className="bg-slate-900 text-white sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-amber-500 rounded-sm flex items-center justify-center">
                <Shield className="w-6 h-6 text-slate-900" />
              </div>
              <div>
                <span className="font-heading text-xl font-bold tracking-tight">TITAN SAFETY</span>
                <span className="ml-2 text-xs bg-amber-500 text-slate-900 px-2 py-0.5 rounded font-bold">SUPERVISOR</span>
              </div>
            </div>
            <nav className="hidden md:flex items-center gap-6">
              <Link to="/supervisor" className="text-white font-medium" data-testid="nav-supervisor">Dashboard</Link>
              <Link to="/workplaces" className="text-slate-300 hover:text-amber-500" data-testid="nav-workplaces">Workplaces</Link>
            </nav>
            <div className="flex items-center gap-4">
              <div className="hidden sm:block text-right">
                <p className="text-sm font-medium">{user?.full_name}</p>
                <p className="text-xs text-slate-400">{user?.email}</p>
              </div>
              <Button variant="ghost" size="icon" onClick={handleLogout} className="text-slate-300 hover:text-white" data-testid="logout-button">
                <LogOut className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-heading text-4xl font-bold text-slate-900 uppercase tracking-tight" data-testid="supervisor-title">Supervisor Dashboard</h1>
            <p className="text-slate-600 mt-1">Monitor employee safety compliance in real-time</p>
          </div>
          <Button onClick={fetchData} variant="outline" className="gap-2" data-testid="refresh-button">
            <RefreshCw className="w-4 h-4" />Refresh
          </Button>
        </div>

        {/* Overview Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card className="tactical-border" data-testid="stat-workplaces">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-bold uppercase text-slate-500">Workplaces</p>
                  <p className="text-4xl font-bold text-slate-900 font-heading mt-2">{overview?.workplaces?.length || 0}</p>
                </div>
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Building2 className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="tactical-border" data-testid="stat-employees">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-bold uppercase text-slate-500">Employees</p>
                  <p className="text-4xl font-bold text-slate-900 font-heading mt-2">{overview?.total_employees || 0}</p>
                </div>
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                  <Users className="w-6 h-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="tactical-border" data-testid="stat-today">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-bold uppercase text-slate-500">Today's Take 5s</p>
                  <p className="text-4xl font-bold text-emerald-600 font-heading mt-2">{overview?.today_take5s || 0}</p>
                </div>
                <div className="w-12 h-12 bg-emerald-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-emerald-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="tactical-border" data-testid="stat-total">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-bold uppercase text-slate-500">Total Take 5s</p>
                  <p className="text-4xl font-bold text-slate-900 font-heading mt-2">{overview?.total_take5s || 0}</p>
                </div>
                <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center">
                  <ClipboardCheck className="w-6 h-6 text-amber-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Employees List */}
          <Card className="border-slate-200" data-testid="employees-list">
            <CardHeader className="border-b">
              <CardTitle className="font-heading text-xl uppercase flex items-center gap-2">
                <Users className="w-5 h-5 text-amber-500" />Employees
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 max-h-96 overflow-y-auto">
              {employees.length === 0 ? (
                <div className="p-6 text-center text-slate-500">No employees found</div>
              ) : (
                <div className="divide-y">
                  {employees.map((emp) => (
                    <button key={emp.user_id} onClick={() => selectEmployee(emp)} className={`w-full p-4 text-left hover:bg-slate-50 transition-colors flex items-center gap-3 ${selectedEmployee?.user_id === emp.user_id ? 'bg-amber-50 border-l-4 border-l-amber-500' : ''}`} data-testid={`employee-${emp.user_id}`}>
                      <div className="w-10 h-10 bg-slate-200 rounded-full flex items-center justify-center overflow-hidden">
                        {emp.profile_photo ? (
                          <img src={emp.profile_photo} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <User className="w-5 h-5 text-slate-500" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-slate-900 truncate">{emp.worker_name}</p>
                        <p className="text-sm text-slate-500">{emp.total_take5s} Take 5s</p>
                      </div>
                      <ChevronRight className="w-5 h-5 text-slate-400" />
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Employee Details */}
          <Card className="border-slate-200 lg:col-span-2" data-testid="employee-details">
            <CardHeader className="border-b">
              <div className="flex items-center justify-between">
                <CardTitle className="font-heading text-xl uppercase">
                  {selectedEmployee ? selectedEmployee.worker_name : 'Select Employee'}
                </CardTitle>
                {selectedEmployee && (
                  <Select value={period} onValueChange={changePeriod}>
                    <SelectTrigger className="w-32" data-testid="period-select"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="today">Today</SelectItem>
                      <SelectItem value="week">This Week</SelectItem>
                      <SelectItem value="month">This Month</SelectItem>
                      <SelectItem value="year">This Year</SelectItem>
                      <SelectItem value="all">All Time</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              </div>
            </CardHeader>
            <CardContent className="p-6">
              {!selectedEmployee ? (
                <div className="text-center text-slate-500 py-12">
                  <User className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                  <p>Select an employee to view their stats</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Stats Grid */}
                  {employeeStats && (
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                      <div className="bg-slate-50 p-4 rounded-lg text-center">
                        <p className="text-2xl font-bold text-slate-900">{employeeStats.stats.today}</p>
                        <p className="text-xs text-slate-500 uppercase font-bold">Today</p>
                      </div>
                      <div className="bg-slate-50 p-4 rounded-lg text-center">
                        <p className="text-2xl font-bold text-slate-900">{employeeStats.stats.this_week}</p>
                        <p className="text-xs text-slate-500 uppercase font-bold">Week</p>
                      </div>
                      <div className="bg-slate-50 p-4 rounded-lg text-center">
                        <p className="text-2xl font-bold text-slate-900">{employeeStats.stats.this_month}</p>
                        <p className="text-xs text-slate-500 uppercase font-bold">Month</p>
                      </div>
                      <div className="bg-slate-50 p-4 rounded-lg text-center">
                        <p className="text-2xl font-bold text-slate-900">{employeeStats.stats.this_year}</p>
                        <p className="text-xs text-slate-500 uppercase font-bold">Year</p>
                      </div>
                      <div className="bg-amber-50 p-4 rounded-lg text-center">
                        <p className="text-2xl font-bold text-amber-600">{employeeStats.stats.all_time}</p>
                        <p className="text-xs text-slate-500 uppercase font-bold">All Time</p>
                      </div>
                    </div>
                  )}

                  {/* Risk Distribution */}
                  {employeeStats && (
                    <div className="flex items-center gap-4">
                      <span className="text-sm font-bold uppercase text-slate-500">Risk Distribution:</span>
                      <Badge className="bg-red-100 text-red-800">{employeeStats.risk_distribution.high} High</Badge>
                      <Badge className="bg-amber-100 text-amber-800">{employeeStats.risk_distribution.medium} Medium</Badge>
                      <Badge className="bg-emerald-100 text-emerald-800">{employeeStats.risk_distribution.low} Low</Badge>
                    </div>
                  )}

                  {/* Take 5 List */}
                  <div className="border rounded-lg overflow-hidden">
                    <div className="bg-slate-900 text-white px-4 py-2 font-heading uppercase text-sm">Recent Take 5s</div>
                    <div className="max-h-64 overflow-y-auto">
                      {employeeTake5s.length === 0 ? (
                        <div className="p-6 text-center text-slate-500">No Take 5s for this period</div>
                      ) : (
                        <div className="divide-y">
                          {employeeTake5s.map((t5) => (
                            <Link key={t5.take5_id} to={`/take5/${t5.take5_id}`} className="block p-4 hover:bg-slate-50" data-testid={`take5-link-${t5.take5_id}`}>
                              <div className="flex items-center justify-between">
                                <div>
                                  <p className="font-semibold text-slate-900">{t5.task_description}</p>
                                  <p className="text-sm text-slate-500">{t5.workplace_name} • {formatDate(t5.created_at)}</p>
                                </div>
                                <Badge className={riskStyles[t5.overall_risk_rating]}>{t5.overall_risk_rating}</Badge>
                              </div>
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Live Activity */}
        <Card className="mt-6 border-slate-200" data-testid="live-activity">
          <CardHeader className="border-b">
            <CardTitle className="font-heading text-xl uppercase flex items-center gap-2">
              <div className="w-3 h-3 bg-emerald-500 rounded-full animate-pulse"></div>
              Live Activity - Today
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {liveData?.today_take5s?.length === 0 ? (
              <div className="p-6 text-center text-slate-500">No Take 5s submitted today yet</div>
            ) : (
              <div className="divide-y max-h-80 overflow-y-auto">
                {liveData?.today_take5s?.map((t5) => (
                  <Link key={t5.take5_id} to={`/take5/${t5.take5_id}`} className="block p-4 hover:bg-slate-50" data-testid={`live-take5-${t5.take5_id}`}>
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-slate-200 rounded-full flex items-center justify-center">
                        <User className="w-5 h-5 text-slate-500" />
                      </div>
                      <div className="flex-1">
                        <p className="font-semibold text-slate-900">{t5.worker_name}</p>
                        <p className="text-sm text-slate-500">{t5.task_description} • {t5.workplace_name}</p>
                      </div>
                      <div className="text-right">
                        <Badge className={riskStyles[t5.overall_risk_rating]}>{t5.overall_risk_rating}</Badge>
                        <p className="text-xs text-slate-500 mt-1">{formatDate(t5.created_at)}</p>
                      </div>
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
