import type { ReactNode } from "react";
import { Card } from "./card";

type StatCardProps = {
  label: string;
  value: string;
  description?: string;
  accent?: ReactNode;
};

export function StatCard({ label, value, description, accent }: StatCardProps) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-semibold tracking-normal text-slate-950">{value}</p>
        </div>
        {accent ? <div className="shrink-0">{accent}</div> : null}
      </div>
      {description ? <p className="mt-3 text-xs leading-5 text-slate-500">{description}</p> : null}
    </Card>
  );
}

