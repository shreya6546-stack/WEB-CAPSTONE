const STATUS_MAP = {
  // Booking statuses
  Pending: 'badge-warning',
  Confirmed: 'badge-success',
  Completed: 'badge-info',
  Cancelled: 'badge-neutral',
  Rejected: 'badge-danger',
  // Payment statuses
  Successful: 'badge-success',
  Failed: 'badge-danger',
  Refunded: 'badge-teal',
  // Package availability
  Available: 'badge-success',
  Limited: 'badge-warning',
  Unavailable: 'badge-danger',
  // Trip statuses
  Planning: 'badge-neutral',
  Upcoming: 'badge-teal',
};

export default function StatusBadge({ status, prefix = '' }) {
  const cls = STATUS_MAP[status] || 'badge-neutral';
  return (
    <span className={`badge ${cls}`}>
      {prefix ? `${prefix}: ` : ''}
      {status}
    </span>
  );
}
