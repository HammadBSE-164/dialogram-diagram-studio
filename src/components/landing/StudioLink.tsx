import { useNavigate } from "@tanstack/react-router";
import type { MouseEvent, ReactNode } from "react";
import { useAuth } from "@/components/AuthContext";

/**
 * Studio entry point for the public home page: verifies the session only when
 * clicked, then opens the studio or sends the visitor to the login page.
 */
export function StudioLink({
  className,
  children,
  onClick,
  ariaLabel,
}: {
  className?: string;
  children: ReactNode;
  onClick?: () => void;
  ariaLabel?: string;
}) {
  const navigate = useNavigate();
  const { checkSession } = useAuth();

  const handleClick = async (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0)
      return;
    event.preventDefault();
    onClick?.();
    const authorized = await checkSession();
    navigate({ to: authorized ? "/studio" : "/login" });
  };

  return (
    <a href="/studio" onClick={handleClick} className={className} aria-label={ariaLabel}>
      {children}
    </a>
  );
}
