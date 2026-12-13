import { useNavigate } from "react-router-dom";
import api, { errorMessage } from "../api";
import type { User } from "../types";
import Button from "./Button";

const Header = ({ user }: { user: User }) => {
  const navigate = useNavigate();

  const logout = async () => {
    try {
      await api.post("/auth/logout");
      navigate("/");
    } catch (error) {
      alert(errorMessage(error));
    }
  };

  return (
    <header className="h-16 border-b border-gray-200 flex items-center justify-end gap-3 px-6">
      {user.avatar ? (
        <img src={user.avatar} alt="" referrerPolicy="no-referrer" className="w-8 h-8 rounded-full" />
      ) : (
        <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-xs">
          {user.name.charAt(0).toUpperCase()}
        </div>
      )}
      <div>
        <p className="text-xs font-medium text-gray-800">{user.name}</p>
        <p className="text-[11px] text-gray-400">{user.email}</p>
      </div>
      <Button variant="secondary" onClick={logout}>
        Logout
      </Button>
    </header>
  );
};

export default Header;
