import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { toast } from 'sonner';
import axios from 'axios';
import { Shield, Plus, Building2, MapPin, Mail, Edit, Trash2, LogOut } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function WorkplacesPage() {
  const { user, logout, getAuthHeaders } = useAuth();
  const [workplaces, setWorkplaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [emails, setEmails] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchWorkplaces();
  }, []);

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

  const resetForm = () => { setName(''); setLocation(''); setEmails(''); setDescription(''); setEditingId(null); };

  const openEditDialog = (wp) => {
    setEditingId(wp.workplace_id);
    setName(wp.name);
    setLocation(wp.location);
    setEmails((wp.supervisor_emails || []).join(', '));
    setDescription(wp.description || '');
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
      const payload = { name, location, supervisor_emails: emailList, description };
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

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background" data-testid="workplaces-page">
      <header className="bg-slate-900 text-white sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to="/dashboard" className="flex items-center gap-3">
              <div className="w-10 h-10 bg-amber-500 rounded-sm flex items-center justify-center">
                <Shield className="w-6 h-6 text-slate-900" />
              </div>
              <span className="font-heading text-xl font-bold tracking-tight">TITAN SAFETY</span>
            </Link>
            <nav className="hidden md:flex items-center gap-6">
              <Link to="/dashboard" className="text-slate-300 hover:text-amber-500" data-testid="nav-dashboard">Dashboard</Link>
              <Link to="/workplaces" className="text-white font-medium" data-testid="nav-workplaces">Workplaces</Link>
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
            <h1 className="font-heading text-4xl font-bold text-slate-900 uppercase tracking-tight" data-testid="workplaces-title">Workplaces</h1>
            <p className="text-slate-600 mt-1">Manage work sites and supervisor notifications</p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={openCreateDialog} className="btn-primary gap-2" data-testid="add-workplace-button">
                <Plus className="w-5 h-5" />Add Workplace
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle className="font-heading text-2xl uppercase">{editingId ? 'Edit' : 'Add'} Workplace</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                <div>
                  <Label className="label-field">Workplace Name</Label>
                  <Input placeholder="e.g., Gold Mine Site A" value={name} onChange={(e) => setName(e.target.value)} className="input-field" data-testid="workplace-name-input" />
                </div>
                <div>
                  <Label className="label-field">Location</Label>
                  <Input placeholder="e.g., Kalgoorlie, WA" value={location} onChange={(e) => setLocation(e.target.value)} className="input-field" data-testid="workplace-location-input" />
                </div>
                <div>
                  <Label className="label-field">Supervisor Emails</Label>
                  <Textarea placeholder="Comma separated emails" value={emails} onChange={(e) => setEmails(e.target.value)} className="input-field min-h-[80px]" data-testid="workplace-emails-input" />
                  <p className="text-xs text-slate-500 mt-1">Take 5s will be emailed to these addresses</p>
                </div>
                <div>
                  <Label className="label-field">Description (Optional)</Label>
                  <Input placeholder="Brief description..." value={description} onChange={(e) => setDescription(e.target.value)} className="input-field" data-testid="workplace-description-input" />
                </div>
                <div className="flex justify-end gap-3 pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)} data-testid="cancel-workplace-button">Cancel</Button>
                  <Button type="submit" className="btn-primary" disabled={submitting} data-testid="save-workplace-button">{submitting ? 'Saving...' : 'Save'}</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {workplaces.length === 0 ? (
          <Card className="border-slate-200">
            <CardContent className="py-12 text-center">
              <Building2 className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <h3 className="font-heading text-xl font-bold text-slate-900 uppercase mb-2">No Workplaces</h3>
              <p className="text-slate-600 mb-6">Add your first workplace to start creating Take 5s</p>
              <Button onClick={openCreateDialog} className="btn-primary gap-2" data-testid="empty-state-add-workplace">
                <Plus className="w-5 h-5" />Add Workplace
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {workplaces.map((wp) => (
              <Card key={wp.workplace_id} className="tactical-border hover:shadow-md transition-shadow" data-testid={`workplace-card-${wp.workplace_id}`}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
                        <Building2 className="w-5 h-5 text-amber-600" />
                      </div>
                      <CardTitle className="font-heading text-lg uppercase">{wp.name}</CardTitle>
                    </div>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openEditDialog(wp)} className="h-8 w-8 text-slate-500 hover:text-amber-600" data-testid={`edit-workplace-${wp.workplace_id}`}>
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(wp.workplace_id)} className="h-8 w-8 text-slate-500 hover:text-red-600" data-testid={`delete-workplace-${wp.workplace_id}`}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <p className="flex items-center gap-2 text-sm text-slate-600"><MapPin className="w-4 h-4 text-slate-400" />{wp.location}</p>
                    <div className="flex items-start gap-2 text-sm text-slate-600">
                      <Mail className="w-4 h-4 text-slate-400 mt-0.5" />
                      <div className="flex flex-wrap gap-1">
                        {(wp.supervisor_emails || []).map((email, idx) => (
                          <span key={idx} className="bg-slate-100 px-2 py-0.5 rounded text-xs">{email}</span>
                        ))}
                      </div>
                    </div>
                    {wp.description && <p className="text-sm text-slate-500 pt-2 border-t">{wp.description}</p>}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
