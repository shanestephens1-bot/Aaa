import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Badge } from '../components/ui/badge';
import { toast } from 'sonner';
import axios from 'axios';
import { Shield, Plus, Building2, MapPin, Mail, Edit, Trash2, LogOut, Phone, Factory, HardHat, Drill, Fuel, Key, Copy, RefreshCw, Users, LogIn } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const INDUSTRY_TYPES = [
  { id: 'mining', label: 'Mining', icon: Drill },
  { id: 'construction', label: 'Construction', icon: HardHat },
  { id: 'oil_gas', label: 'Oil & Gas', icon: Fuel },
  { id: 'general', label: 'General Industry', icon: Factory },
];

export default function WorkplacesPage() {
  const { user, logout, getAuthHeaders } = useAuth();
  const [workplaces, setWorkplaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isJoinDialogOpen, setIsJoinDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [emails, setEmails] = useState('');
  const [description, setDescription] = useState('');
  const [industryType, setIndustryType] = useState('mining');
  const [emergencyNumber, setEmergencyNumber] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isSupervisor = user?.role === 'supervisor';

  useEffect(() => { fetchWorkplaces(); }, []);

  const fetchWorkplaces = async () => {
    try {
      const response = await axios.get(`${API}/workplaces`, { headers: getAuthHeaders() });
      setWorkplaces(response.data);
    } catch (error) {
      toast.error('Failed to load workplaces');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => { logout(); toast.success('Logged out'); };

  const resetForm = () => {
    setName(''); setLocation(''); setEmails(''); setDescription('');
    setIndustryType('mining'); setEmergencyNumber(''); setEditingId(null);
  };

  const openEditDialog = (wp) => {
    setEditingId(wp.workplace_id);
    setName(wp.name);
    setLocation(wp.location);
    setEmails((wp.supervisor_emails || []).join(', '));
    setDescription(wp.description || '');
    setIndustryType(wp.industry_type || 'mining');
    setEmergencyNumber(wp.emergency_number || '');
    setIsDialogOpen(true);
  };

  const openCreateDialog = () => { resetForm(); setIsDialogOpen(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) { toast.error('Name required'); return; }
    if (!location.trim()) { toast.error('Location required'); return; }
    if (!emails.trim()) { toast.error('Supervisor email required'); return; }

    const emailList = emails.split(',').map(e => e.trim()).filter(e => e);
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const invalidEmails = emailList.filter(e => !emailRegex.test(e));
    if (invalidEmails.length > 0) { toast.error(`Invalid: ${invalidEmails.join(', ')}`); return; }

    setSubmitting(true);
    try {
      const payload = { name, location, supervisor_emails: emailList, description, industry_type: industryType, emergency_number: emergencyNumber };
      if (editingId) {
        await axios.put(`${API}/workplaces/${editingId}`, payload, { headers: getAuthHeaders() });
        toast.success('Updated');
      } else {
        await axios.post(`${API}/workplaces`, payload, { headers: getAuthHeaders() });
        toast.success('Created');
      }
      setIsDialogOpen(false);
      resetForm();
      fetchWorkplaces();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoinWorkplace = async (e) => {
    e.preventDefault();
    if (!joinCode.trim()) { toast.error('Enter a join code'); return; }
    
    setSubmitting(true);
    try {
      const response = await axios.post(`${API}/workplaces/join`, { join_code: joinCode.toUpperCase() }, { headers: getAuthHeaders() });
      toast.success(response.data.message);
      setIsJoinDialogOpen(false);
      setJoinCode('');
      fetchWorkplaces();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Invalid join code');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLeaveWorkplace = async (workplaceId, workplaceName) => {
    if (!window.confirm(`Leave ${workplaceName}?`)) return;
    try {
      await axios.post(`${API}/workplaces/${workplaceId}/leave`, {}, { headers: getAuthHeaders() });
      toast.success('Left workplace');
      fetchWorkplaces();
    } catch (error) {
      toast.error('Failed to leave');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this workplace?')) return;
    try {
      await axios.delete(`${API}/workplaces/${id}`, { headers: getAuthHeaders() });
      toast.success('Deleted');
      fetchWorkplaces();
    } catch (error) {
      toast.error('Failed to delete');
    }
  };

  const copyJoinCode = (code) => {
    navigator.clipboard.writeText(code);
    toast.success('Join code copied!');
  };

  const regenerateCode = async (workplaceId) => {
    try {
      const response = await axios.post(`${API}/workplaces/${workplaceId}/regenerate-code`, {}, { headers: getAuthHeaders() });
      toast.success(`New code: ${response.data.join_code}`);
      fetchWorkplaces();
    } catch (error) {
      toast.error('Failed to regenerate code');
    }
  };

  const getIndustryIcon = (type) => {
    const industry = INDUSTRY_TYPES.find(i => i.id === type);
    return industry ? industry.icon : Factory;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100" data-testid="workplaces-page">
      <header className="bg-slate-900 text-white sticky top-0 z-50 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to="/dashboard" className="flex items-center gap-3">
              <div className="w-10 h-10 bg-amber-500 rounded flex items-center justify-center">
                <Shield className="w-6 h-6 text-slate-900" />
              </div>
              <span className="font-heading text-xl font-bold tracking-tight">TITAN SAFETY</span>
            </Link>
            <nav className="hidden md:flex items-center gap-6">
              <Link to="/dashboard" className="text-slate-400 hover:text-white">Dashboard</Link>
              {isSupervisor && <Link to="/supervisor" className="text-slate-400 hover:text-white">Supervisor</Link>}
              <Link to="/workplaces" className="text-white font-medium">Workplaces</Link>
            </nav>
            <div className="flex items-center gap-4">
              <div className="hidden sm:block text-right">
                <p className="text-sm font-medium">{user?.full_name}</p>
                <p className="text-xs text-slate-400 capitalize">{user?.role}</p>
              </div>
              <Button variant="ghost" size="icon" onClick={handleLogout} className="text-slate-400 hover:text-white">
                <LogOut className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-heading text-3xl font-bold text-slate-900 uppercase">Workplaces</h1>
            <p className="text-slate-600">{isSupervisor ? 'Manage sites and share join codes with workers' : 'Your assigned work sites'}</p>
          </div>
          <div className="flex gap-3">
            <Button onClick={() => setIsJoinDialogOpen(true)} variant="outline" className="gap-2" data-testid="join-workplace-btn">
              <LogIn className="w-5 h-5" />Join Site
            </Button>
            {isSupervisor && (
              <Button onClick={openCreateDialog} className="bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold gap-2" data-testid="add-workplace-btn">
                <Plus className="w-5 h-5" />Add Workplace
              </Button>
            )}
          </div>
        </div>

        {/* Join Workplace Dialog */}
        <Dialog open={isJoinDialogOpen} onOpenChange={setIsJoinDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="font-heading text-2xl uppercase">Join Workplace</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleJoinWorkplace} className="space-y-4 mt-4">
              <div>
                <Label className="text-sm font-bold uppercase text-slate-600">Enter Join Code</Label>
                <p className="text-sm text-slate-500 mb-2">Get this code from your supervisor</p>
                <Input 
                  placeholder="e.g., ABC123" 
                  value={joinCode} 
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())} 
                  className="mt-1 text-2xl text-center font-mono tracking-widest h-14" 
                  maxLength={6}
                  data-testid="join-code-input" 
                />
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t">
                <Button type="button" variant="outline" onClick={() => setIsJoinDialogOpen(false)}>Cancel</Button>
                <Button type="submit" className="bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold" disabled={submitting} data-testid="submit-join-btn">
                  {submitting ? 'Joining...' : 'Join Workplace'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Create/Edit Workplace Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-heading text-2xl uppercase">{editingId ? 'Edit' : 'Add'} Workplace</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-bold uppercase text-slate-600">Workplace Name *</Label>
                  <Input placeholder="e.g., Gold Mine Site A" value={name} onChange={(e) => setName(e.target.value)} className="mt-1" data-testid="workplace-name" />
                </div>
                <div>
                  <Label className="text-sm font-bold uppercase text-slate-600">Industry Type *</Label>
                  <Select value={industryType} onValueChange={setIndustryType}>
                    <SelectTrigger className="mt-1" data-testid="industry-select"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {INDUSTRY_TYPES.map(ind => (
                        <SelectItem key={ind.id} value={ind.id}>{ind.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label className="text-sm font-bold uppercase text-slate-600">Location *</Label>
                <Input placeholder="e.g., Kalgoorlie, Western Australia" value={location} onChange={(e) => setLocation(e.target.value)} className="mt-1" data-testid="workplace-location" />
              </div>

              <div>
                <Label className="text-sm font-bold uppercase text-slate-600">Supervisor Emails *</Label>
                <Textarea placeholder="Comma separated emails" value={emails} onChange={(e) => setEmails(e.target.value)} className="mt-1 min-h-[80px]" data-testid="workplace-emails" />
                <p className="text-xs text-slate-500 mt-1">Take 5s will be automatically emailed to these addresses</p>
              </div>

              <div>
                <Label className="text-sm font-bold uppercase text-slate-600">Emergency Contact Number</Label>
                <Input placeholder="e.g., 1800 XXX XXX" value={emergencyNumber} onChange={(e) => setEmergencyNumber(e.target.value)} className="mt-1" data-testid="workplace-emergency" />
              </div>

              <div>
                <Label className="text-sm font-bold uppercase text-slate-600">Description (Optional)</Label>
                <Input placeholder="Brief description..." value={description} onChange={(e) => setDescription(e.target.value)} className="mt-1" data-testid="workplace-desc" />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                <Button type="submit" className="bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold" disabled={submitting} data-testid="save-workplace-btn">
                  {submitting ? 'Saving...' : 'Save'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Workplaces Grid */}
        {workplaces.length === 0 ? (
          <Card className="bg-white">
            <CardContent className="py-16 text-center">
              <Building2 className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <h3 className="font-heading text-xl font-bold text-slate-900 uppercase mb-2">No Workplaces</h3>
              <p className="text-slate-600 mb-6">
                {isSupervisor 
                  ? 'Add your first workplace to start managing Take 5s' 
                  : 'Join a workplace using a code from your supervisor'}
              </p>
              <div className="flex justify-center gap-3">
                <Button onClick={() => setIsJoinDialogOpen(true)} variant="outline" className="gap-2">
                  <LogIn className="w-5 h-5" />Join with Code
                </Button>
                {isSupervisor && (
                  <Button onClick={openCreateDialog} className="bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold gap-2">
                    <Plus className="w-5 h-5" />Add Workplace
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {workplaces.map((wp) => {
              const IndustryIcon = getIndustryIcon(wp.industry_type);
              const industry = INDUSTRY_TYPES.find(i => i.id === wp.industry_type);
              const isOwner = isSupervisor && (wp.supervisor_emails?.includes(user?.email) || wp.created_by === user?.user_id);
              
              return (
                <Card key={wp.workplace_id} className="bg-white shadow-sm hover:shadow-md transition-shadow" data-testid={`workplace-${wp.workplace_id}`}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center">
                          <IndustryIcon className="w-6 h-6 text-amber-600" />
                        </div>
                        <div>
                          <CardTitle className="font-heading text-lg uppercase">{wp.name}</CardTitle>
                          <Badge variant="outline" className="mt-1 text-xs">{industry?.label || 'General'}</Badge>
                        </div>
                      </div>
                      {isOwner && (
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" onClick={() => openEditDialog(wp)} className="h-8 w-8 text-slate-500 hover:text-amber-600">
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(wp.workplace_id)} className="h-8 w-8 text-slate-500 hover:text-red-600">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <p className="flex items-center gap-2 text-sm text-slate-600">
                        <MapPin className="w-4 h-4 text-slate-400" />{wp.location}
                      </p>
                      
                      {/* Join Code Section - Only for supervisors/owners */}
                      {isOwner && wp.join_code && (
                        <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Key className="w-4 h-4 text-amber-600" />
                              <span className="text-xs font-bold uppercase text-amber-700">Join Code</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Button variant="ghost" size="icon" onClick={() => copyJoinCode(wp.join_code)} className="h-7 w-7 text-amber-600 hover:bg-amber-100">
                                <Copy className="w-3 h-3" />
                              </Button>
                              <Button variant="ghost" size="icon" onClick={() => regenerateCode(wp.workplace_id)} className="h-7 w-7 text-amber-600 hover:bg-amber-100">
                                <RefreshCw className="w-3 h-3" />
                              </Button>
                            </div>
                          </div>
                          <p className="text-2xl font-mono font-bold text-amber-800 tracking-widest mt-1">{wp.join_code}</p>
                          <p className="text-xs text-amber-600 mt-1">Share this code with workers to join</p>
                        </div>
                      )}

                      {wp.member_count !== undefined && (
                        <p className="flex items-center gap-2 text-sm text-slate-600">
                          <Users className="w-4 h-4 text-slate-400" />{wp.member_count} members
                        </p>
                      )}
                      
                      {isOwner && (
                        <div className="flex items-start gap-2 text-sm text-slate-600">
                          <Mail className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                          <div className="flex flex-wrap gap-1">
                            {(wp.supervisor_emails || []).map((email, idx) => (
                              <span key={idx} className="bg-slate-100 px-2 py-0.5 rounded text-xs">{email}</span>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {wp.emergency_number && (
                        <p className="flex items-center gap-2 text-sm text-red-600 font-medium">
                          <Phone className="w-4 h-4" />Emergency: {wp.emergency_number}
                        </p>
                      )}
                      
                      {wp.description && <p className="text-sm text-slate-500 pt-2 border-t">{wp.description}</p>}
                      
                      {/* Leave button for workers */}
                      {!isOwner && (
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => handleLeaveWorkplace(wp.workplace_id, wp.name)} 
                          className="w-full mt-2 text-red-600 border-red-200 hover:bg-red-50"
                        >
                          Leave Workplace
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
