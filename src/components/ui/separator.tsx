import * as React from "react";
import { cn } from "@/lib/utils";

export type SeparatorProps = React.HTMLAttributes<HTMLDivElement>;

const Separator = ({ className, ...props }: SeparatorProps) => (
  <div className={cn("h-[1px] w-full bg-border", className)} {...props} />
);

export { Separator };
