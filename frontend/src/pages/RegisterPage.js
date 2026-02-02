import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { toast } from 'sonner';
import { Shield, HardHat, ClipboardCheck, Camera, User } from 'lucide-react';

export default function RegisterPage() {
  const { register } = useAuth();
  const fileInputRef = useRef(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('worker');
  const [profilePhoto, setProfilePhoto] = useState(null);
  const [loading, setLoading] = useState(false);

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (password !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    setLoading(true);

    try {
      await register(email, password, fullName, company, role, profilePhoto);
      toast.success('Account created successfully!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex">
      {/* Left side - Branding */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{ 
            backgroundImage: 'url(https://images.unsplash.com/photo-1603516270950-26e4f5004ffd?crop=entropy&cs=srgb&fm=jpg&q=85)',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-900/90 to-slate-900/50" />
        <div className="relative z-10 flex flex-col justify-center p-12">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-amber-500 rounded-sm flex items-center justify-center">
              <Shield className="w-7 h-7 text-slate-900" />
            </div>
            <h1 className="font-heading text-4xl font-bold text-white tracking-tight">TITAN SAFETY</h1>
          </div>
          <p className="text-xl text-slate-300 max-w-md leading-relaxed">
            Join thousands of workers completing digital Take 5 safety assessments every day.
          </p>
          <div className="mt-12 space-y-4">
            <div className="flex items-center gap-3 text-slate-300">
              <div className="w-8 h-8 bg-amber-500/20 rounded flex items-center justify-center">
                <ClipboardCheck className="w-4 h-4 text-amber-500" />
              </div>
              <span>Quick digital safety assessments</span>
            </div>
            <div className="flex items-center gap-3 text-slate-300">
              <div className="w-8 h-8 bg-amber-500/20 rounded flex items-center justify-center">
                <HardHat className="w-4 h-4 text-amber-500" />
              </div>
              <span>Automatic supervisor notifications</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right side - Register Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 overflow-y-auto">
        <Card className="w-full max-w-md bg-white border-0 shadow-2xl">
          <CardHeader className="space-y-1 pb-4">
            <div className="lg:hidden flex items-center gap-2 mb-4">
              <div className="w-10 h-10 bg-amber-500 rounded-sm flex items-center justify-center">
                <Shield className="w-6 h-6 text-slate-900" />
              </div>
              <span className="font-heading text-2xl font-bold text-slate-900">TITAN SAFETY</span>
            </div>
            <CardTitle className="font-heading text-3xl font-bold text-slate-900 uppercase tracking-tight">Create Account</CardTitle>
            <CardDescription className="text-slate-600">
              Register to start completing digital Take 5s
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Profile Photo */}
              <div className="flex flex-col items-center gap-2">
                <div className="relative">
                  <div className="w-20 h-20 rounded-full bg-slate-200 flex items-center justify-center overflow-hidden border-2 border-amber-500">
                    {profilePhoto ? (
                      <img src={profilePhoto} alt="Profile" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-10 h-10 text-slate-400" />
                    )}
                  </div>
                  <input type="file" accept="image/*" ref={fileInputRef} onChange={handlePhotoUpload} className="hidden" data-testid="register-photo-input" />
                  <Button type="button" size="icon" className="absolute -bottom-1 -right-1 rounded-full bg-amber-500 hover:bg-amber-400 text-slate-900 w-7 h-7" onClick={() => fileInputRef.current?.click()}>
                    <Camera className="w-3 h-3" />
                  </Button>
                </div>
                <p className="text-xs text-slate-500">Add profile photo (optional)</p>
              </div>

              <div>
                <Label className="label-field">Full Name</Label>
                <Input type="text" placeholder="John Smith" value={fullName} onChange={(e) => setFullName(e.target.value)} required className="input-field" data-testid="register-fullname-input" />
              </div>

              <div>
                <Label className="label-field">Email</Label>
                <Input type="email" placeholder="worker@company.com" value={email} onChange={(e) => setEmail(e.target.value)} required className="input-field" data-testid="register-email-input" />
              </div>

              <div>
                <Label className="label-field">Company (Optional)</Label>
                <Input type="text" placeholder="Mining Corp Australia" value={company} onChange={(e) => setCompany(e.target.value)} className="input-field" data-testid="register-company-input" />
              </div>

              {/* Role Selection */}
              <div>
                <Label className="label-field">I am a...</Label>
                <div className="grid grid-cols-2 gap-3">
                  <button type="button" onClick={() => setRole('worker')} className={`p-4 rounded-lg border-2 transition-all ${role === 'worker' ? 'bg-amber-50 border-amber-500' : 'border-slate-200 hover:border-slate-300'}`} data-testid="role-worker">
                    <HardHat className={`w-6 h-6 mx-auto mb-2 ${role === 'worker' ? 'text-amber-600' : 'text-slate-400'}`} />
                    <span className={`font-bold uppercase text-sm ${role === 'worker' ? 'text-amber-600' : 'text-slate-600'}`}>Worker</span>
                  </button>
                  <button type="button" onClick={() => setRole('supervisor')} className={`p-4 rounded-lg border-2 transition-all ${role === 'supervisor' ? 'bg-amber-50 border-amber-500' : 'border-slate-200 hover:border-slate-300'}`} data-testid="role-supervisor">
                    <ClipboardCheck className={`w-6 h-6 mx-auto mb-2 ${role === 'supervisor' ? 'text-amber-600' : 'text-slate-400'}`} />
                    <span className={`font-bold uppercase text-sm ${role === 'supervisor' ? 'text-amber-600' : 'text-slate-600'}`}>Supervisor</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="label-field">Password</Label>
                  <Input type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required className="input-field" data-testid="register-password-input" />
                </div>
                <div>
                  <Label className="label-field">Confirm</Label>
                  <Input type="password" placeholder="••••••••" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required className="input-field" data-testid="register-confirm-password-input" />
                </div>
              </div>

              <Button type="submit" className="w-full btn-primary mt-2" disabled={loading} data-testid="register-submit-button">
                {loading ? 'Creating Account...' : 'Create Account'}
              </Button>
            </form>
            <div className="mt-6 text-center">
              <p className="text-slate-600">
                Already have an account?{' '}
                <Link to="/login" className="text-amber-600 hover:text-amber-700 font-semibold" data-testid="login-link">
                  Sign In
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
