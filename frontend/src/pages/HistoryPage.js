import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Badge } from '../components/ui/badge';
import { toast } from 'sonner';
import axios from 'axios';
import { Shield, LogOut, ClipboardCheck, Truck, AlertTriangle, Calendar, ChevronRight, Filter } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const riskStyles = {
  low: 'bg-emerald-100 text-emerald-800',
  medium: 'bg-amber-100 text-amber-800',
  high: 'bg-red-100 text-red-800',
  extreme: 'bg-purple-100 text-purple-800'
};

export default function HistoryPage() {
  const { user, logout, getAuthHeaders } = useAuth();
  const [take5s, setTake5s] = useState([]);
  const [prestarts, setPrestarts] = useState([]);
  const [hazards, setHazards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('take5');
  const [year, setYear] = useState('');
  const [month, setMonth] = useState('');

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => currentYear - i);
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  useEffect(() => {
    fetchHistory();
  }, [year, month]);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (year) params.append('year', year);
      if (month) params.append('month', month);
      params.append('limit', '100');

      const [t5Res, psRes, hzRes] = await Promise.all([
        axios.get(`${API}/history/take5s?${params}`, { headers: getAuthHeaders() }),
        axios.get(`${API}/history/prestarts?${params}`, { headers: getAuthHeaders() }),
        axios.get(`${API}/hazard-observations?${params}`, { headers: getAuthHeaders() })
      ]);
      setTake5s(t5Res.data);
      setPrestarts(psRes.data);
      setHazards(hzRes.data);
    } catch (e) {
      toast.error('Failed to load history');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-AU', {
      day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  };

  const clearFilters = () => {
    setYear('');
    setMonth('');
  };

  return (
    <div className="min-h-screen bg-slate-100" data-testid="history-page">
      <header className="bg-slate-900 text-white sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/dashboard" className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-500 rounded flex items-center justify-center">
              <Shield className="w-6 h-6 text-slate-900" />
            </div>
            <span className="font-heading text-xl font-bold">SAFE 5</span>
          </Link>
          <nav className="hidden md:flex items-center gap-6">
            <Link to="/dashboard" className="text-slate-400 hover:text-white">Dashboard</Link>
            <Link to="/history" className="text-white font-medium">History</Link>
            <Link to="/settings" className="text-slate-400 hover:text-white">Settings</Link>
          </nav>
          <Button variant="ghost" size="icon" onClick={() => { logout(); toast.success('Logged out'); }} className="text-slate-400">
            <LogOut className="w-5 h-5" />
          </Button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-heading text-3xl font-bold text-slate-900 uppercase">History</h1>
            <p className="text-slate-600">View all your submitted records</p>
          </div>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="py-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <Filter className="w-5 h-5 text-slate-500" />
                <span className="font-medium">Filter:</span>
              </div>
              <Select value={year} onValueChange={setYear}>
                <SelectTrigger className="w-32"><SelectValue placeholder="Year" /></SelectTrigger>
                <SelectContent>
                  {years.map(y => <SelectItem key={y} value={y.toString()}>{y}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={month} onValueChange={setMonth}>
                <SelectTrigger className="w-40"><SelectValue placeholder="Month" /></SelectTrigger>
                <SelectContent>
                  {months.map((m, i) => <SelectItem key={i} value={(i + 1).toString()}>{m}</SelectItem>)}
                </SelectContent>
              </Select>
              {(year || month) && (
                <Button variant="ghost" size="sm" onClick={clearFilters}>Clear</Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          <Button onClick={() => setActiveTab('take5')} variant={activeTab === 'take5' ? 'default' : 'outline'} className="gap-2">
            <ClipboardCheck className="w-4 h-4" />Take 5s ({take5s.length})
          </Button>
          <Button onClick={() => setActiveTab('prestart')} variant={activeTab === 'prestart' ? 'default' : 'outline'} className="gap-2">
            <Truck className="w-4 h-4" />Pre-Starts ({prestarts.length})
          </Button>
          <Button onClick={() => setActiveTab('hazard')} variant={activeTab === 'hazard' ? 'default' : 'outline'} className="gap-2">
            <AlertTriangle className="w-4 h-4" />Hazards ({hazards.length})
          </Button>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : (
          <Card>
            <CardContent className="p-0">
              {/* Take 5s */}
              {activeTab === 'take5' && (
                take5s.length === 0 ? (
                  <div className="p-12 text-center text-slate-500">
                    <ClipboardCheck className="w-16 h-16 mx-auto mb-4 text-slate-300" />
                    <p>No Take 5s found for this period</p>
                  </div>
                ) : (
                  <div className="divide-y">
                    {take5s.map(t => (
                      <Link key={t.take5_id} to={`/take5/${t.take5_id}`} className="flex items-center justify-between p-4 hover:bg-slate-50">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center">
                            <ClipboardCheck className="w-6 h-6 text-amber-600" />
                          </div>
                          <div>
                            <p className="font-medium">{t.task_description || 'Take 5 Submission'}</p>
                            <p className="text-sm text-slate-500">{t.workplace_name}</p>
                            <p className="text-xs text-slate-400 flex items-center gap-1"><Calendar className="w-3 h-3" />{formatDate(t.created_at)}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <Badge className={riskStyles[t.overall_risk_rating]}>{t.overall_risk_rating}</Badge>
                          <ChevronRight className="w-5 h-5 text-slate-400" />
                        </div>
                      </Link>
                    ))}
                  </div>
                )
              )}

              {/* Pre-Starts */}
              {activeTab === 'prestart' && (
                prestarts.length === 0 ? (
                  <div className="p-12 text-center text-slate-500">
                    <Truck className="w-16 h-16 mx-auto mb-4 text-slate-300" />
                    <p>No Pre-Starts found for this period</p>
                  </div>
                ) : (
                  <div className="divide-y">
                    {prestarts.map(p => (
                      <Link key={p.prestart_id} to={`/prestart/${p.prestart_id}`} className="flex items-center justify-between p-4 hover:bg-slate-50">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                            <Truck className="w-6 h-6 text-blue-600" />
                          </div>
                          <div>
                            <p className="font-medium">{p.vehicle_label} - {p.asset_number}</p>
                            <p className="text-sm text-slate-500">{p.workplace_name}</p>
                            <p className="text-xs text-slate-400 flex items-center gap-1"><Calendar className="w-3 h-3" />{formatDate(p.created_at)}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <Badge className={p.fit_for_use ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}>
                            {p.fit_for_use ? 'FIT' : 'NOT FIT'}
                          </Badge>
                          <Badge variant="outline">{p.frequency}</Badge>
                          <ChevronRight className="w-5 h-5 text-slate-400" />
                        </div>
                      </Link>
                    ))}
                  </div>
                )
              )}

              {/* Hazards */}
              {activeTab === 'hazard' && (
                hazards.length === 0 ? (
                  <div className="p-12 text-center text-slate-500">
                    <AlertTriangle className="w-16 h-16 mx-auto mb-4 text-slate-300" />
                    <p>No Hazard Observations found for this period</p>
                  </div>
                ) : (
                  <div className="divide-y">
                    {hazards.map(h => (
                      <div key={h.observation_id} className="flex items-center justify-between p-4 hover:bg-slate-50">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                            <AlertTriangle className="w-6 h-6 text-orange-600" />
                          </div>
                          <div>
                            <p className="font-medium">{h.hazard_type.replace('_', ' ').toUpperCase()}</p>
                            <p className="text-sm text-slate-500">{h.location} - {h.workplace_name}</p>
                            <p className="text-xs text-slate-400 flex items-center gap-1"><Calendar className="w-3 h-3" />{formatDate(h.created_at)}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <Badge className={riskStyles[h.risk_level]}>{h.risk_level}</Badge>
                          <Badge variant="outline">{h.status}</Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              )}
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
