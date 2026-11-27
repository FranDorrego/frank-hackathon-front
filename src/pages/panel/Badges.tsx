import { useI18n } from '../../i18n';

const STATUS: Record<string, string> = {
  intake: 'bg-muted text-muted-foreground',
  ready_for_advisor: 'bg-primary/15 text-primary',
  in_progress: 'bg-warning/15 text-warning',
  closed: 'bg-success/15 text-success',
  escalated: 'bg-danger/15 text-danger',
};
const URGENCY: Record<string, string> = {
  low: 'text-muted-foreground',
  normal: 'text-foreground',
  high: 'font-semibold text-danger',
};

export function StatusBadge({ status }: { status: string }) {
  const { t } = useI18n();
  return <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${STATUS[status] ?? STATUS.intake}`}>{t(`panel.statuses.${status}`)}</span>;
}

export function UrgencyText({ urgency }: { urgency: string }) {
  const { t } = useI18n();
  return <span className={`text-xs ${URGENCY[urgency] ?? ''}`}>{t(`panel.urgencies.${urgency}`)}</span>;
}

export function formatTime(iso: string | null | undefined, lang: string) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString(lang === 'pt' ? 'pt-PT' : 'en-GB', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}
