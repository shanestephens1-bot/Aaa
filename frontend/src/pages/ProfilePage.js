import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { toast } from 'sonner';
import axios from 'axios';
import { Shield, User, Camera, Save, LogOut } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function ProfilePage() {
  const { user, logout, getAuthHeaders } = useAuth();
  const fileInputRef = useRef(null);
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [company, setCompany] = useState(user?.company || '');
  const [profilePhoto, setProfilePhoto] = useState(user?.profile_photo || null);
  const [saving, setSaving] = useState(false);

  const handlePhotoUpload = (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        toast.error('Photo must be less than 2MB');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => setProfilePhoto(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const response = await axios.put(`${API}/auth/profile`, {
        full_name: fullName,
        company: company,
        profile_photo: profilePhoto
      }, { headers: getAuthHeaders() });
      toast.success('Profile updated successfully');
    } catch (error) {
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => { logout(); toast.success('Logged out'); };

  return (
    <div className="min-h-screen bg-background" data-testid="profile-page">
      <header className="bg-slate-900 text-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to="/dashboard" className="flex items-center gap-3">
              <div className="w-10 h-10 bg-amber-500 rounded-sm flex items-center justify-center">
                <Shield className="w-6 h-6 text-slate-900" />
              </div>
              <span className="font-heading text-xl font-bold tracking-tight">TITAN SAFETY</span>
            </Link>
            <Button variant="ghost" size="icon" onClick={handleLogout} className="text-slate-300 hover:text-white" data-testid="logout-button">
              <LogOut className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="font-heading text-4xl font-bold text-slate-900 uppercase tracking-tight" data-testid="profile-title">My Profile</h1>
          <p className="text-slate-600 mt-1">Manage your account information</p>
        </div>

        <Card className="border-slate-200 shadow-lg">
          <CardHeader className="border-b">
            <CardTitle className="font-heading text-xl uppercase">Profile Information</CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            {/* Profile Photo */}
            <div className="flex flex-col items-center gap-4">
              <div className="relative">
                <div className="w-32 h-32 rounded-full bg-slate-200 flex items-center justify-center overflow-hidden border-4 border-amber-500">
                  {profilePhoto ? (
                    <img src={profilePhoto} alt="Profile" className="w-full h-full object-cover" data-testid="profile-photo-preview" />
                  ) : (
                    <User className="w-16 h-16 text-slate-400" />
                  )}
                </div>
                <input type="file" accept="image/*" ref={fileInputRef} onChange={handlePhotoUpload} className="hidden" data-testid="profile-photo-input" />
                <Button size="icon" className="absolute bottom-0 right-0 rounded-full bg-amber-500 hover:bg-amber-400 text-slate-900" onClick={() => fileInputRef.current?.click()} data-testid="upload-photo-button">
                  <Camera className="w-4 h-4" />
                </Button>
              </div>
              <p className="text-sm text-slate-500">Click the camera icon to upload a photo</p>
            </div>

            {/* Form Fields */}
            <div className="space-y-4">
              <div>
                <Label className="label-field">Email</Label>
                <Input value={user?.email || ''} disabled className="input-field bg-slate-100" data-testid="profile-email" />
                <p className="text-xs text-slate-500 mt-1">Email cannot be changed</p>
              </div>

              <div>
                <Label className="label-field">Full Name</Label>
                <Input value={fullName} onChange={(e) => setFullName(e.target.value)} className="input-field" data-testid="profile-fullname" />
              </div>

              <div>
                <Label className="label-field">Company</Label>
                <Input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Your company name" className="input-field" data-testid="profile-company" />
              </div>

              <div>
                <Label className="label-field">Role</Label>
                <Input value={user?.role === 'supervisor' ? 'Supervisor' : 'Worker'} disabled className="input-field bg-slate-100 capitalize" data-testid="profile-role" />
              </div>
            </div>

            <Button onClick={handleSave} disabled={saving} className="btn-primary w-full gap-2" data-testid="save-profile-button">
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </CardContent>
        </Card>

        <div className="mt-6">
          <Link to="/dashboard">
            <Button variant="outline" className="w-full" data-testid="back-to-dashboard">Back to Dashboard</Button>
          </Link>
        </div>
      </main>
    </div>
  );
}
