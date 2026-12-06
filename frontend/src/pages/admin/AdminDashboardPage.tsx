import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Trophy,
  HelpCircle,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import api from '@/config/api';

interface DashboardStats {
  totalUsers: number;
  activeUsers: number;
  totalTeams: number;
  activeTeams: number;
  totalCompetitions: number;
  liveCompetitions: number;
  completedCompetitions: number;
  totalQuestions: number;
  certificatesIssued: number;
}

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        const { data } = await api.get('/admin/stats');
        setStats(data.data);
      } catch (err: unknown) {
        console.error('Failed to load admin stats', err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const statCards = [
    {
      label: 'Total Registered Users',
      value: stats?.totalUsers || 0,
      subtext: `${stats?.activeUsers || 0} active scholars`,
      icon: Users,
      color: 'text-primary bg-info-soft ',
    },
    {
      label: 'Squads Formed',
      value: stats?.totalTeams || 0,
      subtext: `${stats?.activeTeams || 0} ready to compete`,
      icon: Users,
      color: 'text-success bg-success-soft ',
    },
    {
      label: 'Championships',
      value: stats?.totalCompetitions || 0,
      subtext: `${stats?.liveCompetitions || 0} Live Now`,
      icon: Trophy,
      color: 'text-accent-text bg-accent-soft ',
    },
    {
      label: 'Questions in Bank',
      value: stats?.totalQuestions || 0,
      subtext: 'Across all education levels',
      icon: HelpCircle,
      color: 'text-primary bg-primary-soft ',
    },
  ];

  if (loading) {
    return (
      <div className="py-16 text-center">
        <p className="text-sm font-medium text-ink-muted ">Loading admin overview...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in-50 duration-200">
      {/* Header with Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-line ">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-ink ">
            Admin Command Center
          </h1>
          <p className="text-xs sm:text-sm text-ink-muted mt-1">
            System overview, tournament operations, and question curation.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            onClick={() => navigate('/admin/competitions')}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            New Competition
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => navigate('/admin/questions')}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Add Question
          </Button>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card
              key={stat.label}
              className="p-5 glass rounded-card shadow-sm flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-medium text-ink-muted ">
                  {stat.label}
                </p>
                <h3 className="text-2xl sm:text-3xl font-bold font-display text-ink mt-1">
                  {stat.value}
                </h3>
                <p className="text-xs text-ink-muted mt-0.5">{stat.subtext}</p>
              </div>

              <div className={`p-3 rounded-card ${stat.color}`}>
                <Icon className="w-6 h-6" />
              </div>
            </Card>
          );
        })}
      </div>

      {/* Quick Launch Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-6 glass rounded-hero shadow-sm space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-card bg-primary-soft text-primary">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-ink ">
                Competition Lifecycle
              </h4>
              <p className="text-xs text-ink-muted ">
                Open registrations, advance matches, or archive.
              </p>
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            fullWidth
            onClick={() => navigate('/admin/competitions')}
          >
            Manage Competitions →
          </Button>
        </Card>

        <Card className="p-6 glass rounded-hero shadow-sm space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-card bg-primary-soft text-primary">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-ink ">
                Question Bank
              </h4>
              <p className="text-xs text-ink-muted ">
                Curate single, multiple-correct, and image questions.
              </p>
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            fullWidth
            onClick={() => navigate('/admin/questions')}
          >
            Open Question Bank →
          </Button>
        </Card>

        <Card className="p-6 glass rounded-hero shadow-sm space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-card bg-success-soft text-success">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-ink ">
                Audit Trail
              </h4>
              <p className="text-xs text-ink-muted ">
                Track all administrative actions with IP stamps.
              </p>
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            fullWidth
            onClick={() => navigate('/admin/audit-logs')}
          >
            View Audit Logs →
          </Button>
        </Card>
      </div>
    </div>
  );
}
