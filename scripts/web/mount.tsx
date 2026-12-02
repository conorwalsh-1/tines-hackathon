// Entry for the 3B bundle: mounts the existing Next.js pages with a small hash router, so the whole
// app is one page at /app (3B webpage routes serve a single HTML document, like 3B's own example).
import { createRoot } from "react-dom/client";
import { useEffect, useState, type ComponentType } from "react";
import { ToastProvider } from "@/components/ui/Toast";
import { routePath } from "@/lib/params";
import Home from "@/app/page";
import Login from "@/app/login/page";
import Auth from "@/app/auth/[token]/page";
import Dashboard from "@/app/dashboard/page";
import NewEvent from "@/app/events/new/page";
import EditEvent from "@/app/events/[id]/edit/page";
import EventPage from "@/app/events/[id]/page";
import Invite from "@/app/i/[token]/page";
import PaySuccess from "@/app/pay/[token]/success/page";
import Pay from "@/app/pay/[token]/page";

const ROUTES: [RegExp, ComponentType][] = [
  [/^\/$/, Home], [/^\/login\/?$/, Login], [/^\/auth\/[^/]+\/?$/, Auth], [/^\/dashboard\/?$/, Dashboard],
  [/^\/events\/new\/?$/, NewEvent], [/^\/events\/[^/]+\/edit\/?$/, EditEvent], [/^\/events\/[^/]+\/?$/, EventPage],
  [/^\/i\/[^/]+\/?$/, Invite], [/^\/pay\/[^/]+\/success\/?$/, PaySuccess], [/^\/pay\/[^/]+\/?$/, Pay],
];

function NotFound() {
  return <main className="mx-auto max-w-md p-8 text-center"><h1 className="text-xl font-bold">Page not found</h1><a className="underline" href="#/">Go home</a></main>;
}

function App() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const on = () => { setHash(location.hash); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  const path = routePath();
  const Page = ROUTES.find(([re]) => re.test(path))?.[1] ?? NotFound;
  return <Page key={hash} />;
}

createRoot(document.getElementById("root")!).render(<ToastProvider><App /></ToastProvider>);
