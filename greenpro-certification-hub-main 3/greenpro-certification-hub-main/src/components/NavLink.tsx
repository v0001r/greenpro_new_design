"use client";

import NextLink from "next/link";
import { forwardRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";

interface NavLinkProps extends Omit<React.ComponentProps<typeof NextLink>, "href"> {
  to: string;
  className?: string;
  activeClassName?: string;
  pendingClassName?: string;
  /** Exact path match only (react-router `end`) */
  end?: boolean;
}

const NavLink = forwardRef<HTMLAnchorElement, NavLinkProps>(
  ({ className, activeClassName, pendingClassName, to, end, ...props }, ref) => {
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const [path, query] = to.split("?");
    const search = searchParams.toString() ? `?${searchParams.toString()}` : "";

    const pathMatch = end
      ? pathname === path
      : pathname === path || pathname.startsWith(`${path}/`);

    const queryMatch = query
      ? search === `?${query}` || (search === "" && query.split("&").every((p) => searchParams.get(p.split("=")[0]) === p.split("=")[1]))
      : true;

    const isActive = pathMatch && (query ? search === `?${query}` || `${pathname}${search}` === to : true);
    const isPending = false;

    return (
      <NextLink
        ref={ref}
        href={to}
        className={cn(className, isActive && activeClassName, isPending && pendingClassName)}
        {...props}
      />
    );
  }
);

NavLink.displayName = "NavLink";

export { NavLink };
