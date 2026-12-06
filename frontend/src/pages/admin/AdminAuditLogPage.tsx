import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/Badge';
import { Select } from '@/components/ui/Select';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table';
import { Pagination } from '@/components/ui/Pagination';
import api from '@/config/api';

interface AuditLogRow {
  _id: string;
  action: string;
  entityType: string;
  entityId?: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
  userId?: { name: string; email: string; role: string };
  createdAt: string;
}

export function AdminAuditLogPage() {
  const [logs, setLogs] = useState<AuditLogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [entityFilter, setEntityFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchAuditLogs = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/admin/audit-logs', {
        params: {
          entityType: entityFilter !== 'all' ? entityFilter : undefined,
          page,
          limit: 25,
        },
      });
      setLogs(data.data || []);
      setTotalPages(data.meta?.totalPages || 1);
    } catch (err: unknown) {
      toast.error('Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAuditLogs();
  }, [page, entityFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-line ">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-ink ">
            System Audit Trail
          </h1>
          <p className="text-xs sm:text-sm text-ink-muted mt-1">
            Tamper-evident record of all administrative operations, status changes, and configurations.
          </p>
        </div>

        <div className="w-48">
          <Select
            value={entityFilter}
            onChange={(e) => {
              setEntityFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Entities</option>
            <option value="Competition">Competition</option>
            <option value="Question">Question</option>
            <option value="User">User</option>
            <option value="DonationSettings">DonationSettings</option>
          </Select>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Timestamp (IST)</TableHead>
            <TableHead>Admin User</TableHead>
            <TableHead>Action</TableHead>
            <TableHead>Target Entity</TableHead>
            <TableHead>IP Address</TableHead>
            <TableHead>Details</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableRow>
              <TableCell colSpan={6} className="text-center py-8 text-ink-muted ">
                Loading audit records...
              </TableCell>
            </TableRow>
          ) : logs.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="text-center py-8 text-ink-muted ">
                No audit entries found.
              </TableCell>
            </TableRow>
          ) : (
            logs.map((log) => (
            <TableRow key={log._id}>
              <TableCell className="text-xs text-ink-muted">
                {new Date(log.createdAt).toLocaleString('en-IN', {
                  timeZone: 'Asia/Kolkata',
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })}
              </TableCell>
              <TableCell>
                <p className="font-semibold text-xs text-ink ">
                  {log.userId?.name || 'System / Seed'}
                </p>
                <p className="text-xs text-ink-muted ">{log.userId?.email}</p>
              </TableCell>
              <TableCell>
                <Badge variant="info" size="sm" className="font-mono text-xs">
                  {log.action}
                </Badge>
              </TableCell>
              <TableCell className="text-xs font-medium text-ink-body ">
                {log.entityType}
              </TableCell>
              <TableCell className="text-xs font-mono text-ink-muted ">
                {log.ipAddress || '127.0.0.1'}
              </TableCell>
              <TableCell className="max-w-xs truncate text-xs font-mono text-ink-muted">
                {JSON.stringify(log.details || {})}
              </TableCell>
            </TableRow>
          )))}
        </TableBody>
      </Table>

      <Pagination
        currentPage={page}
        totalPages={totalPages}
        onPageChange={setPage}
      />
    </div>
  );
}
