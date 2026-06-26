"use client";

import NextLink from "next/link";
import type { ComponentProps } from "react";

type LinkProps = Omit<ComponentProps<typeof NextLink>, "href"> & {
  to?: string;
  href?: string;
};

/** Next.js Link with optional `to` prop (react-router compatibility) */
export function Link({ to, href, ...props }: LinkProps) {
  const destination = href ?? to ?? "/";
  return <NextLink href={destination} {...props} />;
}
