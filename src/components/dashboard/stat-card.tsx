import { Card } from "@/components/ui/card";

type StatCardProps = {
  label: string;
  value: string;
};

export function StatCard({ label, value }: StatCardProps) {
  return (
    <Card className="flex min-w-0 flex-1 flex-col gap-3 self-stretch">
      <p className="text-[11px] font-semibold tracking-[0.55px] text-muted uppercase">
        {label}
      </p>

      <p className="text-[28px] leading-7 font-bold text-foreground">
        {value}
      </p>
    </Card>
  );
}
