import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { toast } from 'sonner';
import { Shield, HardHat, ClipboardCheck } from 'lucide-react';

export default function RegisterPage() {
  const { register } = useAuth();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    fullName: '',
    company: ''
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (formData.password !== formData.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    if (formData.password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    setLoading(true);

    try {
      await register(formData.email, formData.password, formData.fullName, formData.company);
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
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8">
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
              <div className="space-y-2">
                <Label htmlFor="fullName" className="label-field">Full Name</Label>
                <Input
                  id="fullName"
                  name="fullName"
                  type="text"
                  placeholder="John Smith"
                  value={formData.fullName}
                  onChange={handleChange}
                  required
                  className="input-field"
                  data-testid="register-fullname-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email" className="label-field">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="worker@company.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  className="input-field"
                  data-testid="register-email-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="company" className="label-field">Company (Optional)</Label>
                <Input
                  id="company"
                  name="company"
                  type="text"
                  placeholder="Mining Corp Australia"
                  value={formData.company}
                  onChange={handleChange}
                  className="input-field"
                  data-testid="register-company-input"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="password" className="label-field">Password</Label>
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={handleChange}
                    required
                    className="input-field"
                    data-testid="register-password-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword" className="label-field">Confirm</Label>
                  <Input
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    placeholder="••••••••"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    required
                    className="input-field"
                    data-testid="register-confirm-password-input"
                  />
                </div>
              </div>
              <Button 
                type="submit" 
                className="w-full btn-primary mt-2"
                disabled={loading}
                data-testid="register-submit-button"
              >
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
