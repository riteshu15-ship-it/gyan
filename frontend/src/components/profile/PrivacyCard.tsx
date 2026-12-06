import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Switch } from '@/components/ui/Switch';
import api from '@/config/api';

function errorMessage(err: unknown, fallback: string): string {
  const message = (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message;
  return message ?? fallback;
}

/** Profile section: public-leaderboard privacy and "delete my account and data". */
export function PrivacyCard() {
  const { user, refreshUser, logout } = useAuth();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [passwordError, setPasswordError] = useState<string | undefined>();

  const canDelete = user?.role === 'player' || user?.role === 'teacher';
  const hidden = user?.hideFromLeaderboards === true;

  const toggleHidden = async (next: boolean) => {
    setSaving(true);
    try {
      await api.patch('/users/me', { hideFromLeaderboards: next });
      await refreshUser();
      toast.success(next ? 'You now appear as "Anonymous player" on leaderboards.' : 'Your name shows on leaderboards again.');
    } catch (err) {
      toast.error(errorMessage(err, 'Could not save your privacy setting.'));
    } finally {
      setSaving(false);
    }
  };

  const closeConfirm = () => {
    if (deleting) return;
    setConfirmOpen(false);
    setPassword('');
    setPasswordError(undefined);
  };

  const deleteAccount = async () => {
    if (!password) {
      setPasswordError('Enter your password to confirm');
      return;
    }
    setDeleting(true);
    setPasswordError(undefined);
    try {
      await api.delete('/users/me', { data: { password } });
      toast.success('Your account and personal data were deleted.');
      await logout().catch(() => undefined);
      navigate('/auth', { replace: true });
    } catch (err) {
      setPasswordError(errorMessage(err, 'Could not delete your account. Please try again.'));
      setDeleting(false);
    }
  };

  return (
    <Card className="p-6 sm:p-8" aria-labelledby="privacy-heading">
      <h3 id="privacy-heading" className="flex items-center gap-2 text-base font-semibold text-ink">
        <ShieldCheck className="h-5 w-5 text-primary" aria-hidden />
        Privacy and data
      </h3>
      <p className="mt-1 text-sm text-ink-muted">
        Public leaderboards show only your first name and the first letter of your last name.
      </p>

      <div className="mt-4 space-y-4 divide-y divide-line">
        <Switch
          label="Hide me from public leaderboards"
          description="Your rank still counts, but others see “Anonymous player” instead of your name and photo."
          checked={hidden}
          onCheckedChange={toggleHidden}
          disabled={saving}
        />

        <div className="flex flex-col gap-3 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-ink-muted">
            Read our{' '}
            <Link to="/privacy" className="font-medium text-primary underline underline-offset-2">
              Privacy Policy
            </Link>{' '}
            and{' '}
            <Link to="/terms" className="font-medium text-primary underline underline-offset-2">
              Terms
            </Link>
            .
          </p>
          {canDelete && (
            <Button variant="danger" onClick={() => setConfirmOpen(true)} leftIcon={<Trash2 className="h-4 w-4" aria-hidden />}>
              Delete my account
            </Button>
          )}
        </div>
      </div>

      <Modal
        open={confirmOpen}
        onOpenChange={(open) => (open ? setConfirmOpen(true) : closeConfirm())}
        title="Delete your account and data?"
        description="This cannot be undone."
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={closeConfirm} disabled={deleting}>
              Keep my account
            </Button>
            <Button variant="danger" onClick={deleteAccount} loading={deleting}>
              Delete permanently
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-sm text-ink-body">
          <p>
            Your name, email, phone, photo, school, city and sign-in details are erased and you are signed out. Your notifications and class
            memberships are removed.
          </p>
          <p>
            Scores and ranks stay so other players’ results remain correct, but they show “Deleted user” and can no longer be linked to you.
          </p>
          <Input
            label="Your password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={passwordError}
            required
          />
        </div>
      </Modal>
    </Card>
  );
}
