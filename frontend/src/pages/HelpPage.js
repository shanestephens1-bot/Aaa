import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { toast } from 'sonner';
import { Shield, LogOut, HelpCircle, ClipboardCheck, Truck, AlertTriangle, Users, Building2, Key, Settings, ChevronRight, Mail } from 'lucide-react';

export default function HelpPage() {
  const { user, logout } = useAuth();

  const helpSections = [
    {
      title: 'Getting Started',
      icon: HelpCircle,
      items: [
        { q: 'How do I join a workplace?', a: 'Go to Workplaces, click "Join Site", and enter the 6-character code your supervisor gave you.' },
        { q: 'What is a Take 5?', a: 'A Take 5 (also called Good to Go) is a pre-task safety assessment following the SLAM method: Stop, Look, Assess, Manage.' },
        { q: 'How do I change my password?', a: 'Go to Settings > Change Password. You can also use "Forgot Password" on the login screen.' }
      ]
    },
    {
      title: 'Take 5 / Good to Go',
      icon: ClipboardCheck,
      items: [
        { q: 'When should I complete a Take 5?', a: 'Before starting any task, when conditions change, or when moving to a new work area.' },
        { q: 'What is the Risk Matrix?', a: 'A 5x5 grid to assess risk based on Likelihood (how likely) × Consequence (how severe). Click a cell to select.' },
        { q: 'Who receives my Take 5?', a: 'It\'s automatically emailed to all supervisors configured for your selected workplace.' }
      ]
    },
    {
      title: 'Pre-Start Inspections',
      icon: Truck,
      items: [
        { q: 'Daily vs Weekly pre-starts?', a: 'Daily: Quick check before each shift. Weekly: More detailed inspection covering additional items.' },
        { q: 'What if I find a fault?', a: 'Document it, take photos, and mark the vehicle as "Not Fit for Use". Your supervisor will be notified.' },
        { q: 'What vehicles are covered?', a: 'Light vehicles, forklifts, trucks, telehandlers, excavators, loaders, cranes, EWPs, drill rigs, and more.' }
      ]
    },
    {
      title: 'Hazard Observations',
      icon: AlertTriangle,
      items: [
        { q: 'What should I report?', a: 'Unsafe acts, unsafe conditions, near misses, environmental issues - anything that could cause harm.' },
        { q: 'How do I report a hazard?', a: 'Click "Report Hazard" from the dashboard. Include photos and be as specific as possible about the location.' },
        { q: 'What happens after I report?', a: 'Your supervisor is immediately notified via email and can track the hazard status in the app.' }
      ]
    },
    {
      title: 'For Supervisors',
      icon: Users,
      items: [
        { q: 'How do I add workers to my site?', a: 'Create a workplace, then share its 6-character Join Code with your workers.' },
        { q: 'Can I regenerate the Join Code?', a: 'Yes, go to Workplaces, find your site, and click the refresh icon next to the code.' },
        { q: 'Where can I see all submissions?', a: 'Your Supervisor Dashboard shows live activity, employee stats, and all Take 5s/Pre-Starts for your sites.' }
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-slate-100" data-testid="help-page">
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
            <Link to="/settings" className="text-slate-400 hover:text-white">Settings</Link>
            <Link to="/help" className="text-white font-medium">Help</Link>
          </nav>
          <Button variant="ghost" size="icon" onClick={() => { logout(); toast.success('Logged out'); }} className="text-slate-400">
            <LogOut className="w-5 h-5" />
          </Button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        <div>
          <h1 className="font-heading text-3xl font-bold text-slate-900 uppercase">Help & Support</h1>
          <p className="text-slate-600">Everything you need to know about using Safe 5</p>
        </div>

        {/* Quick Setup Guide */}
        <Card className="bg-amber-50 border-amber-200">
          <CardHeader>
            <CardTitle className="text-amber-800">Quick Setup Guide</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-amber-500 text-white rounded-full flex items-center justify-center font-bold flex-shrink-0">1</div>
                <div>
                  <p className="font-medium">Get a Join Code</p>
                  <p className="text-sm text-slate-600">Ask your supervisor for your workplace's 6-character join code</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-amber-500 text-white rounded-full flex items-center justify-center font-bold flex-shrink-0">2</div>
                <div>
                  <p className="font-medium">Join Your Workplace</p>
                  <p className="text-sm text-slate-600">Go to Workplaces → Join Site → Enter the code</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-amber-500 text-white rounded-full flex items-center justify-center font-bold flex-shrink-0">3</div>
                <div>
                  <p className="font-medium">Start Submitting</p>
                  <p className="text-sm text-slate-600">Complete Take 5s, Pre-Starts, and report hazards from your dashboard</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* FAQ Sections */}
        {helpSections.map((section, idx) => {
          const Icon = section.icon;
          return (
            <Card key={idx}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Icon className="w-5 h-5 text-amber-500" />
                  {section.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {section.items.map((item, i) => (
                  <div key={i} className="border-b last:border-0 pb-4 last:pb-0">
                    <p className="font-medium text-slate-900">{item.q}</p>
                    <p className="text-sm text-slate-600 mt-1">{item.a}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          );
        })}

        {/* Contact Support */}
        <Card>
          <CardContent className="py-6 text-center">
            <Mail className="w-12 h-12 text-slate-400 mx-auto mb-4" />
            <h3 className="font-bold text-lg mb-2">Still need help?</h3>
            <p className="text-slate-600 mb-4">Contact your site supervisor or IT administrator for additional support.</p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
