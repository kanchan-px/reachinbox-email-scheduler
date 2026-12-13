import { useCallback, useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate, useSearchParams } from "react-router-dom";

import api from "../api";
import { usePolling } from "../hooks/usePolling";
import type { Counts, User } from "../types";
import Header from "./Header";
import Sidebar from "./Sidebar";

const DashboardLayout = () => {
  const [user, setUser] = useState<User | null>(null);
  const [counts, setCounts] = useState<Counts>({ scheduled: 0, sent: 0 });
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const slack = params.get("slack");
  const { pathname } = useLocation();

  useEffect(() => {
    api
      .get<{ user: User }>("/auth/me")
      .then((r) => setUser(r.data.user))
      .catch(() => navigate("/"));
  }, [navigate]);

  const loadCounts = useCallback(() => {
    api.get<Counts>("/emails/counts").then((r) => setCounts(r.data)).catch(() => {});
  }, []);
  usePolling(loadCounts);
  useEffect(loadCounts, [loadCounts, pathname]); // refresh right after composing

  if (!user) {
    return <div className="min-h-screen flex items-center justify-center text-sm text-gray-500">Loading...</div>;
  }

  return (
    <div className="min-h-screen flex">
      <Sidebar counts={counts} />
      <main className="flex-1 min-w-0">
        <Header user={user} />
        {slack && (
          <p className={`px-6 py-2 text-xs ${slack === "success" ? "text-green-600" : "text-red-500"}`}>
            {slack === "success" ? "Slack connected." : "Slack connection failed. Please try again."}
          </p>
        )}
        <Outlet />
      </main>
    </div>
  );
};

export default DashboardLayout;
