import { Clock3, Send } from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";
import type { Counts } from "../types";
import Button from "./Button";
import SlackButton from "./SlackButton";

const links = [
  { to: "/dashboard", label: "Scheduled Emails", icon: Clock3, key: "scheduled" },
  { to: "/sent", label: "Sent Emails", icon: Send, key: "sent" },
] as const;

const Sidebar = ({ counts }: { counts: Counts }) => {
  const navigate = useNavigate();

  return (
    <aside className="w-56 border-r border-gray-200 p-4 flex flex-col gap-4 shrink-0">
      <div className="text-2xl font-black">ONG</div>
      <Button onClick={() => navigate("/compose")}>Compose New Email</Button>
      <nav className="flex flex-col gap-1">
        {links.map(({ to, label, icon: Icon, key }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-2 h-9 px-3 rounded-lg text-xs ${isActive ? "bg-[#e5f5ec]" : "hover:bg-gray-50"}`
            }
          >
            <Icon size={14} />
            <span className="flex-1">{label}</span>
            <span className="text-gray-400">{counts[key]}</span>
          </NavLink>
        ))}
      </nav>
      <SlackButton />
    </aside>
  );
};

export default Sidebar;
