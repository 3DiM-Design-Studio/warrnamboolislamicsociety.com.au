import Link from "next/link";
import { Icon, type IconName } from "@/components/admin/icons";
import { Card } from "@/components/admin/ui";

/** One number on the Overview page. The whole card is a link to the page that explains it. */
export function Kpi({ href, icon, label, value, sub }: { href: string; icon: IconName; label: string; value: string; sub: string }) {
  return (
    <Link href={href} className="group block min-w-0 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2">
      <Card className="grid h-full gap-3 transition group-hover:border-brand-dark">
        <div className="flex flex-col items-start gap-2 font-semibold sm:flex-row sm:items-center sm:gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-mint text-forest">
            <Icon name={icon} />
          </span>
          {label}
        </div>
        <div className="truncate text-xl font-bold leading-tight tracking-tight tabular-nums sm:text-3xl">{value}</div>
        <div className="line-clamp-2 text-sm text-muted">{sub}</div>
      </Card>
    </Link>
  );
}
