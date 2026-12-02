// Stand-in for next/link in the 3B bundle: hash links ("/app#/path") change route without a reload.
import { forwardRef, type AnchorHTMLAttributes } from "react";
import { appHref } from "@/lib/params";

type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & { href: string; prefetch?: boolean; replace?: boolean; scroll?: boolean };

const Link = forwardRef<HTMLAnchorElement, Props>(function Link({ href, prefetch: _p, replace: _r, scroll: _s, ...rest }, ref) {
  return <a ref={ref} href={href.startsWith("/") ? appHref(href) : href} {...rest} />;
});
export default Link;
