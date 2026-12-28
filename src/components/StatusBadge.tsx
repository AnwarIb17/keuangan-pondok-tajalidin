import type { ParticipantStatus } from '../types';
import { statusLabel } from '../lib/calc';
import { IconAlert, IconCheck, IconClock } from './Icons';

export function StatusBadge({ status }: { status: ParticipantStatus }) {
  const icon = status === 'lunas' ? <IconCheck width={14} height={14} /> : status === 'lewat' ? <IconAlert width={14} height={14} /> : <IconClock width={14} height={14} />;
  return (
    <span className={`badge badge-${status}`}>
      {icon}
      {statusLabel(status)}
    </span>
  );
}

export function PaidBadge({ paid }: { paid: boolean }) {
  return (
    <span className={`badge ${paid ? 'badge-lunas' : 'badge-belum'}`}>
      {paid ? <IconCheck width={14} height={14} /> : <IconClock width={14} height={14} />}
      {paid ? 'Sudah setor' : 'Belum setor'}
    </span>
  );
}
