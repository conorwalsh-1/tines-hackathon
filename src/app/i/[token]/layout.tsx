// Static export: one placeholder page; the 3B Web step serves it for every token.
export const generateStaticParams = () => [{ token: "_" }];

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
