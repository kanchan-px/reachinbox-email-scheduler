import { useEffect, useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";

import Sidebar from "./Sidebar";
import api from "../api";
import type { User } from "../types";

const DashboardLayout = () => {
  const [user, setUser] = useState<User | null>(null);

  const [scheduledCount, setScheduledCount] = useState(0);
  const [sentCount, setSentCount] = useState(0);

  const [loading, setLoading] = useState(true);

  const navigate = useNavigate();

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const userResponse = await api.get("/auth/me");

        const currentUser = userResponse.data.user;

        setUser(currentUser);

        const [scheduledResponse, sentResponse] =
          await Promise.all([
            api.get(
              `/emails/scheduled/${currentUser.id}`
            ),
            api.get(
              `/emails/sent/${currentUser.id}`
            ),
          ]);

        setScheduledCount(
          scheduledResponse.data.count
        );

        setSentCount(
          sentResponse.data.count
        );
      } catch (error) {
        console.error(
          "Failed to load dashboard:",
          error
        );

        navigate("/");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-gray-500">
        Loading...
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-white flex">
      <Sidebar
        user={user}
        scheduledCount={scheduledCount}
        sentCount={sentCount}
      />

      <main className="flex-1 min-w-0">
        <Outlet
          context={{
            user,
          }}
        />
      </main>
    </div>
  );
};

export default DashboardLayout;