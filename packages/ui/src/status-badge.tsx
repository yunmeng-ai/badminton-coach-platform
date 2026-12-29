import { Badge } from "./badge";

type StatusBadgeProps = {
  status: string;
  label?: string;
};

const statusTone: Record<string, "emerald" | "sky" | "amber" | "rose" | "slate" | "violet"> = {
  active: "emerald",
  approved: "emerald",
  completed: "emerald",
  scheduled: "sky",
  pending: "amber",
  pending_coach_confirm: "amber",
  pending_payment: "amber",
  need_more_info: "amber",
  unpaid: "amber",
  mock_paid: "emerald",
  partial_refunded: "violet",
  refunding: "violet",
  refunded: "slate",
  rejected: "rose",
  cancelled: "slate",
  inactive: "slate",
  offline: "slate",
  online: "emerald"
};

export function StatusBadge({ status, label }: StatusBadgeProps) {
  return <Badge tone={statusTone[status] ?? "slate"}>{label ?? status}</Badge>;
}
