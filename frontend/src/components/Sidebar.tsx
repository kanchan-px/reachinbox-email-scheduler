import { Clock3, Send, ChevronDown } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

import type { User } from "../types";
import api from "../api";

interface SidebarProps {
  user: User;
  scheduledCount?: number;
  sentCount?: number;
}

const Sidebar = ({ user, scheduledCount, sentCount }: SidebarProps) => {
  const navigate = useNavigate();
  const location = useLocation();

  const isScheduled = location.pathname === "/dashboard";
  const isSent = location.pathname === "/sent";

  const handleSlackConnect = () => {
  const apiUrl =
    import.meta.env.VITE_API_URL ||
    "http://localhost:5000/api";

  window.location.href =
    `${apiUrl}/slack/oauth?userId=${user.id}`;
};

  const handleLogout = async () => {
    try {
      await api.post("/auth/logout");

      navigate("/");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <aside className="w-[210px] min-h-screen border-r border-gray-200 bg-white flex-shrink-0">
      {/* Logo */}
      <div className="px-5 pt-5">
        <div className="text-[28px] font-black tracking-[-2px] text-black">
          ONG
        </div>
      </div>

      {/* User */}
      <div className="px-4 mt-2">
        <button className="w-full h-[46px] rounded-[14px] bg-[#f4f6f5] flex items-center px-2.5 gap-2">
          {user.avatar ? (
            <img
              src={user.avatar}
              alt={user.name}
              className="w-[28px] h-[28px] rounded-full object-cover"
            />
          ) : (
            <div className="w-[28px] h-[28px] rounded-full bg-gray-300 flex items-center justify-center text-[11px] font-medium">
              {user.name.charAt(0).toUpperCase()}
            </div>
          )}

          <div className="flex-1 text-left min-w-0">
            <p className="text-[12px] font-medium text-gray-800 truncate">
              {user.name}
            </p>

            <p className="text-[9px] text-gray-400 truncate">{user.email}</p>
          </div>

          <ChevronDown size={15} className="text-gray-400" />
        </button>
      </div>

      {/* Logout */}
      {/* Account actions */}
      <div className="px-4 mt-2">
        <button
          onClick={handleLogout}
          className="w-full h-[30px] rounded-[8px] flex items-center px-3 text-[11px] text-gray-500 hover:bg-red-50 hover:text-red-500 transition"
        >
          Logout
        </button>
      </div>

      {/* Compose */}
      <div className="px-4 mt-3">
        <button
          onClick={() => navigate("/compose")}
          className="w-full h-[28px] rounded-full border border-[#00b341] text-[#00a83b] text-[12px] font-medium hover:bg-[#f0fff6] transition"
        >
          Compose
        </button>
      </div>

      {/* Slack Connect */}
      <div className="px-4 mt-3">
        <button
          onClick={handleSlackConnect}
          className="w-full h-[36px] rounded-[8px] border border-gray-200 text-[11px] text-gray-600 hover:bg-gray-50"
        >
          Connect Slack
        </button>
      </div>

      {/* Navigation */}
      <div className="px-4 mt-7">
        <p className="text-[9px] uppercase tracking-wide text-gray-400 mb-2">
          Core
        </p>

        <button
          onClick={() => navigate("/dashboard")}
          className={`w-full h-[32px] rounded-[10px] flex items-center px-3 gap-2 text-[12px] transition ${
            isScheduled
              ? "bg-[#e5f5ec] text-gray-800"
              : "text-gray-700 hover:bg-gray-50"
          }`}
        >
          <Clock3 size={14} strokeWidth={1.7} />

          <span className="flex-1 text-left">Scheduled</span>

          <span className="text-[10px] text-gray-400">{scheduledCount}</span>
        </button>

        <button
          onClick={() => navigate("/sent")}
          className={`w-full h-[32px] rounded-[10px] flex items-center px-3 gap-2 text-[12px] transition ${
            isSent
              ? "bg-[#e5f5ec] text-gray-800"
              : "text-gray-700 hover:bg-gray-50"
          }`}
        >
          <Send size={14} strokeWidth={1.7} />

          <span className="flex-1 text-left">Sent</span>

          <span className="text-[10px] text-gray-400">{sentCount}</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
