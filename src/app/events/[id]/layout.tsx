// Static export: one placeholder page; the 3B Web step serves it for every id.
export const generateStaticParams = () => [{ id: "_" }];

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
