"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Prints the page; in the browser dialog the user picks "Save as PDF". Hidden when printing. */
export function PrintButton({ className }: { className?: string }) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => window.print()}
      className={cn("print:hidden", className)}
    >
      <Printer className="size-4" aria-hidden />
      Print / Save as PDF
    </Button>
  );
}
