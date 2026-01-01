import * as React from "react";
import { cn } from "@/lib/utils";

interface AccordionItemProps {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}

export const AccordionItem = ({ title, children, defaultOpen }: AccordionItemProps) => {
  return (
    <details
      className="rounded-lg border bg-card/60 px-4 py-3 shadow-sm transition hover:border-primary/50"
      open={defaultOpen}
    >
      <summary className="cursor-pointer text-sm font-semibold text-foreground">{title}</summary>
      <div className={cn("mt-2 text-sm text-muted-foreground")}>{children}</div>
    </details>
  );
};
