import { QuotationStatus } from '@/types/database';
import { cn } from '@/lib/utils';

interface StatusBadgeProps {
  status: QuotationStatus;
  className?: string;
}

const statusConfig: Record<QuotationStatus, { label: string; className: string }> = {
  draft: { label: 'Draft', className: 'status-draft' },
  sent: { label: 'Sent', className: 'status-sent' },
  follow_up: { label: 'Follow Up', className: 'status-follow-up' },
  approved: { label: 'Approved', className: 'status-approved' },
  rejected: { label: 'Rejected', className: 'status-rejected' },
  converted: { label: 'Converted', className: 'status-converted' },
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = statusConfig[status];
  
  return (
    <span className={cn('status-badge', config.className, className)}>
      {config.label}
    </span>
  );
}
