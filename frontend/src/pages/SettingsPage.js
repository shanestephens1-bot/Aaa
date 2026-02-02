import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { toast } from 'sonner';
import axios from 'axios';
import { Shield, LogOut, User, Lock, Bell, Trash2, Save } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function SettingsPage() {
  const { user, logout, getAuthHeaders, updateUser } = useAuth();
  const navigate = useNavigate();
  
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [emergencyContact, setEmergencyContact] = useState(user?.emergency_contact || '');
  const [emergencyPhone, setEmergencyPhone] = useState(user?.emergency_phone || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      const res = await axios.put(`${API}/auth/profile`, {
        full_name: fullName,
        phone,
        emergency_contact: emergencyContact,
        emergency_phone: emergencyPhone
      }, { headers: getAuthHeaders() });
      updateUser(res.data);
      toast.success('Profile updated');
    } catch (e) {
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword) { toast.error('Enter current password'); return; }
    if (!newPassword) { toast.error('Enter new password'); return; }
    if (newPassword.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    if (newPassword !== confirmPassword) { toast.error('Passwords do not match'); return; }

    setSaving(true);
    try {
      await axios.put(`${API}/auth/change-password`, {
        current_password: currentPassword,
        new_password: newPassword
      }, { headers: getAuthHeaders() });
      toast.success('Password changed');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to change password');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100" data-testid="settings-page">
      <header className="bg-slate-900 text-white sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/dashboard" className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-500 rounded flex items-center justify-center">
              <Shield className="w-6 h-6 text-slate-900" />
            </div>
            <span className="font-heading text-xl font-bold">SAFE 5</span>
          </Link>
          <nav className="hidden md:flex items-center gap-6">
            <Link to="/dashboard" className="text-slate-400 hover:text-white">Dashboard</Link>
            <Link to="/settings" className="text-white font-medium">Settings</Link>
            <Link to="/help" className="text-slate-400 hover:text-white">Help</Link>
          </nav>
          <Button variant="ghost" size="icon" onClick={() => { logout(); toast.success('Logged out'); }} className="text-slate-400">
            <LogOut className="w-5 h-5" />
          </Button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        <h1 className="font-heading text-3xl font-bold text-slate-900 uppercase">Account Settings</h1>

        {/* Profile Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><User className="w-5 h-5 text-amber-500" />Profile Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-bold uppercase text-slate-600">Full Name</Label>
                <Input value={fullName} onChange={(e) => setFullName(e.target.value)} className="mt-1" />
              </div>
              <div>
                <Label className="text-sm font-bold uppercase text-slate-600">Email</Label>
                <Input value={user?.email || ''} disabled className="mt-1 bg-slate-100" />
              </div>
              <div>
                <Label className="text-sm font-bold uppercase text-slate-600">Phone</Label>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="04XX XXX XXX" className="mt-1" />
              </div>
              <div>
                <Label className="text-sm font-bold uppercase text-slate-600">Role</Label>
                <Input value={user?.role?.toUpperCase() || ''} disabled className="mt-1 bg-slate-100" />
              </div>
            </div>
            
            <div className="border-t pt-4 mt-4">
              <h4 className="font-bold text-slate-700 mb-3">Emergency Contact</h4>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-bold uppercase text-slate-600">Contact Name</Label>
                  <Input value={emergencyContact} onChange={(e) => setEmergencyContact(e.target.value)} placeholder="John Doe" className="mt-1" />
                </div>
                <div>
                  <Label className="text-sm font-bold uppercase text-slate-600">Contact Phone</Label>
                  <Input value={emergencyPhone} onChange={(e) => setEmergencyPhone(e.target.value)} placeholder="04XX XXX XXX" className="mt-1" />
                </div>
              </div>
            </div>

            <Button onClick={handleSaveProfile} disabled={saving} className="bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold gap-2">
              <Save className="w-4 h-4" />{saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </CardContent>
        </Card>

        {/* Password Change */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Lock className="w-5 h-5 text-amber-500" />Change Password</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-sm font-bold uppercase text-slate-600">Current Password</Label>
              <Input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="mt-1" />
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-bold uppercase text-slate-600">New Password</Label>
                <Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="mt-1" />
              </div>
              <div>
                <Label className="text-sm font-bold uppercase text-slate-600">Confirm New Password</Label>
                <Input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="mt-1" />
              </div>
            </div>
            <Button onClick={handleChangePassword} disabled={saving} variant="outline" className="gap-2">
              <Lock className="w-4 h-4" />Change Password
            </Button>
          </CardContent>
        </Card>

        {/* Quick Links */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Links</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Link to="/profile" className="block p-3 rounded-lg hover:bg-slate-50 border">
              <p className="font-medium">Edit Profile Photo</p>
              <p className="text-sm text-slate-500">Update your profile picture</p>
            </Link>
            <Link to="/workplaces" className="block p-3 rounded-lg hover:bg-slate-50 border">
              <p className="font-medium">Manage Workplaces</p>
              <p className="text-sm text-slate-500">Join or leave workplaces</p>
            </Link>
            <Link to="/help" className="block p-3 rounded-lg hover:bg-slate-50 border">
              <p className="font-medium">Help & Support</p>
              <p className="text-sm text-slate-500">Get help with using Safe 5</p>
            </Link>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
