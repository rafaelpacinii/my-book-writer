import { Link } from "react-router";
import type { ComponentProps } from "react";
import { buttonStyles, type ButtonVariant } from "@/components/ui/buttonStyles";

export function LinkButton({ variant = "primary", className = "", ...props }: ComponentProps<typeof Link> & { variant?: ButtonVariant }) {
  return <Link data-motion={variant} className={`${buttonStyles(variant)} ${className}`} {...props} />;
}
