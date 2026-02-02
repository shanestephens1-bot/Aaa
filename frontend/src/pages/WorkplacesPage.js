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
import { 
  Shield, 
  Plus, 
  Building2,
  MapPin,
  Mail,
  Edit,
  Trash2,
  LogOut,
  X
} from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function WorkplacesPage() {
  const { user, logout, getAuthHeaders } = useAuth();
  const [workplaces, setWorkplaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingWorkplace, setEditingWorkplace] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    location: '',
    supervisor_emails: '',
    description: ''
  });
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

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
  };

  const resetForm = () => {
    setFormData({
      name: '',
      location: '',
      supervisor_emails: '',
      description: ''
    });
    setEditingWorkplace(null);
  };

  const openEditDialog = (workplace) => {
    setEditingWorkplace(workplace);
    setFormData({
      name: workplace.name,
      location: workplace.location,
      supervisor_emails: workplace.supervisor_emails.join(', '),
      description: workplace.description || ''
    });
    setIsDialogOpen(true);
  };

  const openCreateDialog = () => {
    resetForm();
    setIsDialogOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      toast.error('Workplace name is required');
      return;
    }
    if (!formData.location.trim()) {
      toast.error('Location is required');
      return;
    }
    if (!formData.supervisor_emails.trim()) {
      toast.error('At least one supervisor email is required');
      return;
    }

    const emails = formData.supervisor_emails.split(',').map(e => e.trim()).filter(e => e);
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const invalidEmails = emails.filter(e => !emailRegex.test(e));
    
    if (invalidEmails.length > 0) {
      toast.error(`Invalid email(s): ${invalidEmails.join(', ')}`);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: formData.name,
        location: formData.location,
        supervisor_emails: emails,
        description: formData.description
      };

      if (editingWorkplace) {
        await axios.put(`${API}/workplaces/${editingWorkplace.workplace_id}`, payload, { headers: getAuthHeaders() });
        toast.success('Workplace updated successfully');
      } else {
        await axios.post(`${API}/workplaces`, payload, { headers: getAuthHeaders() });
        toast.success('Workplace created successfully');
      }

      setIsDialogOpen(false);
      resetForm();
      fetchWorkplaces();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to save workplace');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (workplaceId) => {
    if (!window.confirm('Are you sure you want to delete this workplace?')) {
      return;
    }

    try {
      await axios.delete(`${API}/workplaces/${workplaceId}`, { headers: getAuthHeaders() });
      toast.success('Workplace deleted');
      fetchWorkplaces();
    } catch (error) {
      toast.error('Failed to delete workplace');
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
      {/* Header */}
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
              <Link to="/dashboard" className="text-slate-300 hover:text-amber-500 transition-colors" data-testid="nav-dashboard">
                Dashboard
              </Link>
              <Link to="/workplaces" className="text-white font-medium hover:text-amber-500 transition-colors" data-testid="nav-workplaces">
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
        {/* Title & Actions */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-heading text-4xl font-bold text-slate-900 uppercase tracking-tight" data-testid="workplaces-title">
              Workplaces
            </h1>
            <p className="text-slate-600 mt-1">Manage your work sites and supervisor notifications</p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={openCreateDialog} className="btn-primary gap-2" data-testid="add-workplace-button">
                <Plus className="w-5 h-5" />
                Add Workplace
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle className="font-heading text-2xl uppercase tracking-tight">
                  {editingWorkplace ? 'Edit Workplace' : 'Add New Workplace'}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                <div>
                  <Label className="label-field">Workplace Name</Label>
                  <Input
                    placeholder="e.g., Gold Mine Site A"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="input-field"
                    data-testid="workplace-name-input"
                  />
                </div>
                <div>
                  <Label className="label-field">Location</Label>
                  <Input
                    placeholder="e.g., Kalgoorlie, Western Australia"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="input-field"
                    data-testid="workplace-location-input"
                  />
                </div>
                <div>
                  <Label className="label-field">Supervisor Emails</Label>
                  <Textarea
                    placeholder="Enter supervisor emails separated by commas&#10;e.g., supervisor1@company.com, supervisor2@company.com"
                    value={formData.supervisor_emails}
                    onChange={(e) => setFormData({ ...formData, supervisor_emails: e.target.value })}
                    className="input-field min-h-[100px]"
                    data-testid="workplace-emails-input"
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    Take 5 reports will be automatically emailed to these addresses
                  </p>
                </div>
                <div>
                  <Label className="label-field">Description (Optional)</Label>
                  <Textarea
                    placeholder="Brief description of the workplace..."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="input-field"
                    data-testid="workplace-description-input"
                  />
                </div>
                <div className="flex justify-end gap-3 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsDialogOpen(false)}
                    data-testid="cancel-workplace-button"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="btn-primary"
                    disabled={submitting}
                    data-testid="save-workplace-button"
                  >
                    {submitting ? 'Saving...' : editingWorkplace ? 'Update' : 'Create'}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Workplaces Grid */}
        {workplaces.length === 0 ? (
          <Card className="border-slate-200">
            <CardContent className="py-12 text-center">
              <Building2 className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <h3 className="font-heading text-xl font-bold text-slate-900 uppercase mb-2">No Workplaces Yet</h3>
              <p className="text-slate-600 mb-6">Add your first workplace to start creating Take 5s</p>
              <Button onClick={openCreateDialog} className="btn-primary gap-2" data-testid="empty-state-add-workplace">
                <Plus className="w-5 h-5" />
                Add Your First Workplace
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {workplaces.map((workplace) => (
              <Card key={workplace.workplace_id} className="tactical-border hover:shadow-md transition-shadow" data-testid={`workplace-card-${workplace.workplace_id}`}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
                        <Building2 className="w-5 h-5 text-amber-600" />
                      </div>
                      <CardTitle className="font-heading text-lg uppercase tracking-tight">
                        {workplace.name}
                      </CardTitle>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEditDialog(workplace)}
                        className="h-8 w-8 text-slate-500 hover:text-amber-600"
                        data-testid={`edit-workplace-${workplace.workplace_id}`}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(workplace.workplace_id)}
                        className="h-8 w-8 text-slate-500 hover:text-red-600"
                        data-testid={`delete-workplace-${workplace.workplace_id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm text-slate-600">
                      <MapPin className="w-4 h-4 text-slate-400" />
                      <span>{workplace.location}</span>
                    </div>
                    <div className="flex items-start gap-2 text-sm text-slate-600">
                      <Mail className="w-4 h-4 text-slate-400 mt-0.5" />
                      <div className="flex flex-wrap gap-1">
                        {workplace.supervisor_emails.map((email, idx) => (
                          <span key={idx} className="bg-slate-100 px-2 py-0.5 rounded text-xs">
                            {email}
                          </span>
                        ))}
                      </div>
                    </div>
                    {workplace.description && (
                      <p className="text-sm text-slate-500 pt-2 border-t border-slate-100">
                        {workplace.description}
                      </p>
                    )}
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
