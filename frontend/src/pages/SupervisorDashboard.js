import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { toast } from 'sonner';
import axios from 'axios';
import { Shield, Users, ClipboardCheck, AlertTriangle, Building2, LogOut, Calendar, TrendingUp, User, ChevronRight, RefreshCw, Sun, Moon, Sunset, Activity, BarChart3, Target } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const SHIFTS = {
  day: { label: 'Day', icon: Sun, color: 'bg-amber-100 text-amber-800' },
  afternoon: { label: 'Afternoon', icon: Sunset, color: 'bg-orange-100 text-orange-800' },
  night: { label: 'Night', icon: Moon, color: 'bg-indigo-100 text-indigo-800' },
};

export default function SupervisorDashboard() {
  const { user, logout, getAuthHeaders } = useAuth();
  const [overview, setOverview] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [liveData, setLiveData] = useState(null);
  const [trends, setTrends] = useState(null);
  const [compliance, setCompliance] = useState(null);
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
      const [overviewRes, employeesRes, liveRes, trendsRes, complianceRes] = await Promise.all([
        axios.get(`${API}/supervisor/stats/overview`, { headers }),
        axios.get(`${API}/supervisor/employees`, { headers }),
        axios.get(`${API}/supervisor/live`, { headers }),
        axios.get(`${API}/stats/trends?days=7`, { headers }),
        axios.get(`${API}/stats/compliance`, { headers })
      ]);
      setOverview(overviewRes.data);
      setEmployees(employeesRes.data);
      setLiveData(liveRes.data);
      setTrends(trendsRes.data);
      setCompliance(complianceRes.data);
    } catch (error) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const fetchLiveData = async () => {
    try {
      const response = await axios.get(`${API}/supervisor/live`, { headers: getAuthHeaders() });
      setLiveData(response.data);
    } catch (error) {
      console.error('Refresh failed');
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

  const formatShortDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-AU', { day: 'numeric', month: 'short' });
  };

  const riskStyles = { low: 'bg-emerald-100 text-emerald-800', medium: 'bg-amber-100 text-amber-800', high: 'bg-red-100 text-red-800' };
  const currentShift = liveData?.current_shift || overview?.current_shift || 'day';
  const ShiftIcon = SHIFTS[currentShift]?.icon || Sun;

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
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-amber-500 rounded flex items-center justify-center">
                <Shield className="w-6 h-6 text-slate-900" />
              </div>
              <div>
                <span className="font-heading text-xl font-bold tracking-tight">TITAN SAFETY</span>
                <Badge className="ml-2 bg-amber-500 text-slate-900 font-bold">SUPERVISOR</Badge>
              </div>
            </div>
            <nav className="hidden md:flex items-center gap-6">
              <Link to="/supervisor" className="text-white font-medium">Dashboard</Link>
              <Link to="/dashboard" className="text-slate-400 hover:text-white">Worker View</Link>
              <Link to="/workplaces" className="text-slate-400 hover:text-white">Workplaces</Link>
            </nav>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 px-3 py-1 bg-slate-800 rounded-full">
                <ShiftIcon className="w-4 h-4 text-amber-500" />
                <span className="text-sm font-medium">{SHIFTS[currentShift]?.label} Shift</span>
              </div>
              <Button variant="ghost" size="icon" onClick={handleLogout} className="text-slate-400 hover:text-white">
                <LogOut className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Header Row */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-heading text-3xl font-bold text-slate-900 uppercase">Supervisor Dashboard</h1>
            <p className="text-slate-600">Real-time safety compliance monitoring</p>
          </div>
          <Button onClick={fetchData} variant="outline" className="gap-2">
            <RefreshCw className="w-4 h-4" />Refresh
          </Button>
        </div>

        {/* Top Stats Row */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
          <Card className="bg-white shadow-sm">
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">Sites</p>
                  <p className="text-3xl font-bold text-slate-900">{overview?.workplaces?.length || 0}</p>
                </div>
                <Building2 className="w-8 h-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-white shadow-sm">
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">Workers</p>
                  <p className="text-3xl font-bold text-slate-900">{overview?.total_employees || 0}</p>
                </div>
                <Users className="w-8 h-8 text-purple-500" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-emerald-50 shadow-sm border-emerald-200">
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase text-emerald-700">Today</p>
                  <p className="text-3xl font-bold text-emerald-700">{overview?.today_take5s || 0}</p>
                </div>
                <Activity className="w-8 h-8 text-emerald-500" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-white shadow-sm">
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">All Time</p>
                  <p className="text-3xl font-bold text-slate-900">{overview?.total_take5s || 0}</p>
                </div>
                <ClipboardCheck className="w-8 h-8 text-amber-500" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-white shadow-sm">
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">Compliance</p>
                  <p className="text-3xl font-bold text-slate-900">{compliance?.compliance_score || 0}%</p>
                </div>
                <Target className="w-8 h-8 text-emerald-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Shift Breakdown */}
        <Card className="bg-white shadow-sm mb-6">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-heading uppercase flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-amber-500" />Today by Shift
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4">
              {Object.entries(SHIFTS).map(([key, shift]) => {
                const Icon = shift.icon;
                const count = overview?.shift_breakdown?.[key] || 0;
                const isCurrentShift = key === currentShift;
                return (
                  <div key={key} className={`p-4 rounded-lg border-2 ${isCurrentShift ? 'border-amber-400 bg-amber-50' : 'border-slate-200 bg-slate-50'}`}>
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${shift.color}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-slate-900">{count}</p>
                        <p className="text-sm text-slate-600">{shift.label} Shift</p>
                      </div>
                      {isCurrentShift && <Badge className="ml-auto bg-amber-500 text-slate-900">CURRENT</Badge>}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Live Activity Feed */}
          <Card className="lg:col-span-2 bg-white shadow-sm">
            <CardHeader className="border-b">
              <CardTitle className="text-lg font-heading uppercase flex items-center gap-2">
                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                Live Activity Feed
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 max-h-80 overflow-y-auto">
              {liveData?.today_take5s?.length === 0 ? (
                <div className="p-8 text-center text-slate-500">
                  <ClipboardCheck className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                  <p>No Take 5s submitted today yet</p>
                </div>
              ) : (
                <div className="divide-y">
                  {liveData?.today_take5s?.slice(0, 10).map((t5) => {
                    const ShiftIcon = SHIFTS[t5.shift]?.icon || Sun;
                    return (
                      <Link key={t5.take5_id} to={`/take5/${t5.take5_id}`} className="flex items-center gap-4 p-4 hover:bg-slate-50 transition-colors">
                        <div className="w-10 h-10 bg-slate-200 rounded-full flex items-center justify-center flex-shrink-0">
                          <User className="w-5 h-5 text-slate-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-slate-900 truncate">{t5.worker_name}</p>
                          <p className="text-sm text-slate-500 truncate">{t5.task_description}</p>
                          <p className="text-xs text-slate-400">{t5.workplace_name}</p>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <Badge className={riskStyles[t5.overall_risk_rating]}>{t5.overall_risk_rating}</Badge>
                          <div className="flex items-center gap-1 mt-1 text-xs text-slate-500">
                            <ShiftIcon className="w-3 h-3" />
                            {formatDate(t5.created_at)}
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Risk Distribution */}
          <Card className="bg-white shadow-sm">
            <CardHeader className="border-b">
              <CardTitle className="text-lg font-heading uppercase flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-500" />Risk Overview
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-4 h-4 bg-red-500 rounded"></div>
                  <span className="flex-1 text-slate-600">High Risk</span>
                  <span className="text-2xl font-bold text-red-600">{overview?.risk_distribution?.high || 0}</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-4 h-4 bg-amber-500 rounded"></div>
                  <span className="flex-1 text-slate-600">Medium Risk</span>
                  <span className="text-2xl font-bold text-amber-600">{overview?.risk_distribution?.medium || 0}</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-4 h-4 bg-emerald-500 rounded"></div>
                  <span className="flex-1 text-slate-600">Low Risk</span>
                  <span className="text-2xl font-bold text-emerald-600">{overview?.risk_distribution?.low || 0}</span>
                </div>
              </div>

              {/* Simple bar chart */}
              <div className="mt-6">
                <p className="text-xs font-bold uppercase text-slate-500 mb-2">Distribution</p>
                <div className="h-4 bg-slate-100 rounded-full overflow-hidden flex">
                  {overview?.total_take5s > 0 && (
                    <>
                      <div className="bg-red-500 h-full" style={{ width: `${(overview?.risk_distribution?.high / overview?.total_take5s) * 100}%` }}></div>
                      <div className="bg-amber-500 h-full" style={{ width: `${(overview?.risk_distribution?.medium / overview?.total_take5s) * 100}%` }}></div>
                      <div className="bg-emerald-500 h-full" style={{ width: `${(overview?.risk_distribution?.low / overview?.total_take5s) * 100}%` }}></div>
                    </>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Employee Stats Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
          {/* Employees List */}
          <Card className="bg-white shadow-sm">
            <CardHeader className="border-b">
              <CardTitle className="text-lg font-heading uppercase flex items-center gap-2">
                <Users className="w-5 h-5 text-amber-500" />Workers ({employees.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 max-h-96 overflow-y-auto">
              {employees.length === 0 ? (
                <div className="p-6 text-center text-slate-500">No workers yet</div>
              ) : (
                <div className="divide-y">
                  {employees.map((emp) => (
                    <button key={emp.user_id} onClick={() => selectEmployee(emp)} className={`w-full p-4 text-left hover:bg-slate-50 transition-colors flex items-center gap-3 ${selectedEmployee?.user_id === emp.user_id ? 'bg-amber-50 border-l-4 border-l-amber-500' : ''}`}>
                      <div className="w-10 h-10 bg-slate-200 rounded-full flex items-center justify-center overflow-hidden flex-shrink-0">
                        {emp.profile_photo ? <img src={emp.profile_photo} alt="" className="w-full h-full object-cover" /> : <User className="w-5 h-5 text-slate-500" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-slate-900 truncate">{emp.worker_name}</p>
                        <p className="text-xs text-slate-500">{emp.total_take5s} Take 5s total</p>
                      </div>
                      <ChevronRight className="w-5 h-5 text-slate-400 flex-shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Employee Details */}
          <Card className="lg:col-span-2 bg-white shadow-sm">
            <CardHeader className="border-b">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-heading uppercase">
                  {selectedEmployee ? selectedEmployee.worker_name : 'Select a Worker'}
                </CardTitle>
                {selectedEmployee && (
                  <Select value={period} onValueChange={changePeriod}>
                    <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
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
                <div className="text-center text-slate-500 py-8">
                  <User className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                  <p>Select a worker to view their statistics</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Stats Grid */}
                  {employeeStats && (
                    <div className="grid grid-cols-5 gap-3">
                      <div className="bg-slate-50 p-3 rounded-lg text-center">
                        <p className="text-2xl font-bold text-slate-900">{employeeStats.stats.today}</p>
                        <p className="text-xs text-slate-500 font-bold uppercase">Today</p>
                      </div>
                      <div className="bg-slate-50 p-3 rounded-lg text-center">
                        <p className="text-2xl font-bold text-slate-900">{employeeStats.stats.this_week}</p>
                        <p className="text-xs text-slate-500 font-bold uppercase">Week</p>
                      </div>
                      <div className="bg-slate-50 p-3 rounded-lg text-center">
                        <p className="text-2xl font-bold text-slate-900">{employeeStats.stats.this_month}</p>
                        <p className="text-xs text-slate-500 font-bold uppercase">Month</p>
                      </div>
                      <div className="bg-slate-50 p-3 rounded-lg text-center">
                        <p className="text-2xl font-bold text-slate-900">{employeeStats.stats.this_year}</p>
                        <p className="text-xs text-slate-500 font-bold uppercase">Year</p>
                      </div>
                      <div className="bg-amber-50 p-3 rounded-lg text-center border border-amber-200">
                        <p className="text-2xl font-bold text-amber-700">{employeeStats.stats.all_time}</p>
                        <p className="text-xs text-amber-600 font-bold uppercase">All Time</p>
                      </div>
                    </div>
                  )}

                  {/* Risk Distribution */}
                  {employeeStats && (
                    <div className="flex items-center gap-4">
                      <span className="text-sm font-bold uppercase text-slate-500">Risk:</span>
                      <Badge className="bg-red-100 text-red-800">{employeeStats.risk_distribution.high} High</Badge>
                      <Badge className="bg-amber-100 text-amber-800">{employeeStats.risk_distribution.medium} Medium</Badge>
                      <Badge className="bg-emerald-100 text-emerald-800">{employeeStats.risk_distribution.low} Low</Badge>
                    </div>
                  )}

                  {/* Take 5 List */}
                  <div className="border rounded-lg overflow-hidden">
                    <div className="bg-slate-900 text-white px-4 py-2 font-heading uppercase text-sm">Take 5 History</div>
                    <div className="max-h-48 overflow-y-auto">
                      {employeeTake5s.length === 0 ? (
                        <div className="p-6 text-center text-slate-500">No Take 5s for this period</div>
                      ) : (
                        <div className="divide-y">
                          {employeeTake5s.slice(0, 10).map((t5) => (
                            <Link key={t5.take5_id} to={`/take5/${t5.take5_id}`} className="flex items-center justify-between p-3 hover:bg-slate-50">
                              <div>
                                <p className="font-medium text-slate-900 text-sm">{t5.task_description}</p>
                                <p className="text-xs text-slate-500">{t5.workplace_name} • {formatDate(t5.created_at)}</p>
                              </div>
                              <Badge className={riskStyles[t5.overall_risk_rating]}>{t5.overall_risk_rating}</Badge>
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

        {/* 7-Day Trend */}
        {trends && trends.data && trends.data.length > 0 && (
          <Card className="mt-6 bg-white shadow-sm">
            <CardHeader className="border-b">
              <CardTitle className="text-lg font-heading uppercase flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-amber-500" />7-Day Trend
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="flex items-end gap-2 h-32">
                {trends.data.map((day, idx) => {
                  const maxVal = Math.max(...trends.data.map(d => d.total), 1);
                  const height = (day.total / maxVal) * 100;
                  return (
                    <div key={idx} className="flex-1 flex flex-col items-center">
                      <div className="w-full bg-slate-100 rounded-t relative" style={{ height: '100px' }}>
                        <div className="absolute bottom-0 left-0 right-0 bg-amber-500 rounded-t transition-all" style={{ height: `${height}%` }}>
                          {day.high > 0 && <div className="absolute top-0 left-0 right-0 bg-red-500 rounded-t" style={{ height: `${(day.high / day.total) * 100}%` }}></div>}
                        </div>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">{formatShortDate(day._id)}</p>
                      <p className="text-sm font-bold text-slate-900">{day.total}</p>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
