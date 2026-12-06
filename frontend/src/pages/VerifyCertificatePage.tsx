import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  Download,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { downloadOrShareCertificate } from '@/lib/certificateMobile';
import api from '@/config/api';
import type { VerifiedCertificate } from '@/types';

export function VerifyCertificatePage() {
  const { certificateId } = useParams<{ certificateId: string }>();
  const [cert, setCert] = useState<VerifiedCertificate | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!certificateId) return;

    const verify = async () => {
      try {
        setLoading(true);
        setError(null);
        const { data } = await api.get(`/certificates/verify/${certificateId}`);
        setCert(data.data);
      } catch (err: any) {
        setError(
          err.response?.data?.message ||
            'Certificate with this identifier could not be verified.'
        );
      } finally {
        setLoading(false);
      }
    };

    verify();
  }, [certificateId]);

  if (loading) {
    return (
      <div className="app-bg flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 border-4 border-primary/30 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-sm font-semibold text-ink-muted ">
          Querying official GYAN-26 credential registry...
        </p>
      </div>
    );
  }

  return (
    <div className="app-bg flex flex-col justify-between p-4 sm:p-6 lg:p-8">
      {/* Top Navbar Header */}
      <header className="max-w-4xl w-full mx-auto flex items-center justify-between pb-6 border-b border-line ">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-card flex items-center justify-center text-primary-on font-bold text-lg shadow-md bg-primary">
            G
          </div>
          <div>
            <span className="text-lg font-bold font-display text-ink ">
              GYAN<span className="text-primary">-26</span>
            </span>
            <p className="text-xs text-ink-muted font-medium">
              National Talent Olympiad Verification Portal
            </p>
          </div>
        </Link>

        <Badge variant="info" size="sm">
          Public Registry
        </Badge>
      </header>

      {/* Main Verification Body */}
      <main className="max-w-2xl w-full mx-auto my-8 space-y-6">
        {error ? (
          <Card className="p-8 text-center glass border-danger/30 rounded-hero shadow-sm space-y-4">
            <div className="w-16 h-16 rounded-card bg-danger-soft text-danger-text flex items-center justify-center mx-auto">
              <XCircle className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <h1 className="text-xl sm:text-2xl font-bold font-display text-ink ">
                Invalid or Unverified Credential
              </h1>
              <p className="text-xs sm:text-sm text-ink-muted max-w-md mx-auto">
                {error}
              </p>
            </div>

            <p className="text-xs font-mono text-ink-muted ">
              Query Identifier: {certificateId}
            </p>

            <div className="pt-2">
              <Link to="/">
                <Button size="sm" variant="secondary">
                  Return to Home
                </Button>
              </Link>
            </div>
          </Card>
        ) : cert ? (
          <Card className="p-6 sm:p-10 glass rounded-hero shadow-md space-y-6 relative overflow-hidden">
            {/* Seal of Authenticity Banner */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-line ">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-card bg-success-soft text-success flex items-center justify-center shadow-sm">
                  <CheckCircle2 className="w-7 h-7 stroke-[2.5]" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm sm:text-base text-success ">
                      Verified by GYAN-26
                    </span>
                    <Badge variant="success" size="sm">
                      Official Record
                    </Badge>
                  </div>
                  <p className="text-xs text-ink-muted mt-0.5 font-mono">
                    ID: {cert.certificateId}
                  </p>
                </div>
              </div>

              <div className="text-left sm:text-right">
                <span className="text-xs uppercase font-bold text-ink-muted ">
                  Conferral Date (IST)
                </span>
                <p className="text-xs font-semibold text-ink-body ">
                  {new Date(cert.issuedAt).toLocaleDateString('en-IN', {
                    timeZone: 'Asia/Kolkata',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </p>
              </div>
            </div>

            {/* Recipient Details */}
            <div className="space-y-4">
              <div>
                <span className="text-xs uppercase font-bold text-ink-muted tracking-wider">
                  {cert.kind === 'quiz' ? 'Awarded to' : 'Candidate Awarded'}
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold font-display text-ink mt-0.5">
                  {cert.recipientName}
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-card bg-surface-muted border border-line text-xs">
                <div>
                  <span className="text-ink-muted font-medium">
                    {cert.kind === 'quiz' ? 'Quiz passed' : 'Championship'}
                  </span>
                  <p className="font-bold text-ink mt-0.5">
                    {cert.competitionName}
                  </p>
                  <p className="text-xs text-primary font-semibold">{cert.category}</p>
                </div>

                <div>
                  <span className="text-ink-muted font-medium">
                    {cert.kind === 'quiz' ? 'Issued by' : 'Squad Representation'}
                  </span>
                  <p className="font-bold text-ink mt-0.5">
                    {cert.kind === 'quiz' ? cert.issuerName || 'Quiz creator' : cert.teamName}
                  </p>
                  {cert.kind === 'quiz' && cert.passPercent !== undefined && (
                    <p className="text-xs text-ink-muted ">Pass mark {cert.passPercent}%</p>
                  )}
                </div>
              </div>

              {/* Tournament Accomplishment */}
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-card bg-accent-soft border border-accent/30 ">
                  <p className="text-xs font-bold uppercase text-accent-text ">
                    {cert.kind === 'quiz' ? 'Result' : 'Rank'}
                  </p>
                  <p className="text-xl font-bold font-display text-accent-text mt-0.5">
                    {cert.kind === 'quiz' ? 'Passed' : `#${cert.rank}`}
                  </p>
                </div>

                <div className="p-3 rounded-card bg-info-soft border border-info/30 ">
                  <p className="text-xs font-bold uppercase text-info ">
                    Score
                  </p>
                  <p className="text-xl font-bold font-display text-primary mt-0.5">
                    {cert.kind === 'quiz' && cert.maxScore ? `${cert.score}/${cert.maxScore}` : cert.score}
                  </p>
                </div>

                <div className="p-3 rounded-card bg-success-soft border border-success/30 ">
                  <p className="text-xs font-bold uppercase text-success ">
                    Accuracy
                  </p>
                  <p className="text-xl font-bold font-display text-success mt-0.5">
                    {Math.round(cert.accuracy * 100)}%
                  </p>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-4 border-t border-line flex flex-col sm:flex-row items-center justify-between gap-3">
              <Button
                className="w-full sm:w-auto"
                leftIcon={<Download className="w-4 h-4" />}
                onClick={() =>
                  downloadOrShareCertificate(
                    cert.certificateId,
                    `GYAN-26 Certificate - ${cert.recipientName}`
                  )
                }
              >
                Download Official PDF
              </Button>

              <p className="text-xs text-ink-muted text-center sm:text-right">
                Cryptographically hashed • DPDP Act Compliant
              </p>
            </div>
          </Card>
        ) : null}
      </main>

      {/* Footer */}
      <footer className="max-w-4xl w-full mx-auto text-center text-xs text-ink-muted pt-6 border-t border-line ">
        © 2026 GYAN-26 • National Talent Olympiad • All Rights Reserved.
      </footer>
    </div>
  );
}
