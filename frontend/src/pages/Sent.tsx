import { useEffect, useState } from "react";
import {
  Search,
  SlidersHorizontal,
  RefreshCw,
  Star,
} from "lucide-react";
import {
  useNavigate,
  useOutletContext,
} from "react-router-dom";

import api from "../api";
import type { Email, User } from "../types";

const Sent = () => {
  const { user } = useOutletContext<{ user: User }>();
  const navigate = useNavigate();

  const [emails, setEmails] = useState<Email[]>([]);
  const [searchResults, setSearchResults] = useState<Email[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);

  const fetchEmails = async () => {
    try {
      setLoading(true);

      const response = await api.get(
        `/emails/sent/${user.id}`
      );

      setEmails(response.data.emails);
    } catch (error) {
      console.error(
        "Failed to fetch sent emails:",
        error
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmails();
  }, [user.id]);

  const handleSearch = async (value: string) => {
    setSearch(value);

    if (!value.trim()) {
      setSearchResults([]);
      return;
    }

    try {
      setSearching(true);

      const response = await api.get(
        "/search/emails",
        {
          params: {
            userId: user.id,
            q: value,
          },
        }
      );

      setSearchResults(response.data.emails);
    } catch (error) {
      console.error("Search failed:", error);
    } finally {
      setSearching(false);
    }
  };

  const displayedEmails = search.trim()
    ? searchResults.filter(
        (email) =>
          email.status === "SENT" ||
          email.status === "FAILED"
      )
    : emails;

  return (
    <div className="h-screen overflow-hidden">
      {/* Top bar */}
      <div className="h-[70px] flex items-center px-6 gap-4">
        <div className="w-[545px] h-[30px] bg-[#f4f6f5] rounded-full flex items-center px-3">
          <Search
            size={13}
            className="text-gray-400"
          />

          <input
            value={search}
            onChange={(e) =>
              handleSearch(e.target.value)
            }
            placeholder="Search"
            className="ml-2 flex-1 bg-transparent outline-none text-[11px] placeholder:text-gray-400"
          />

          {searching && (
            <span className="text-[9px] text-gray-400">
              Searching...
            </span>
          )}
        </div>

        <button className="text-gray-400">
          <SlidersHorizontal size={15} />
        </button>

        <button
          onClick={fetchEmails}
          className="text-gray-400 hover:text-gray-600"
        >
          <RefreshCw size={14} />
        </button>
      </div>

      {/* Content */}
      {loading ? (
        <div className="px-8 py-10 text-sm text-gray-400">
          Loading sent emails...
        </div>
      ) : displayedEmails.length === 0 ? (
        <div className="px-8 py-10 text-sm text-gray-400">
          {search.trim()
            ? "No matching sent emails."
            : "No sent emails."}
        </div>
      ) : (
        <div>
          {displayedEmails.map((email) => (
            <div
              key={email.id}
              onClick={() =>
                navigate(`/emails/${email.id}`)
              }
              className="h-[64px] border-b border-gray-100 flex items-center px-8 cursor-pointer hover:bg-gray-50"
            >
              <div className="w-[160px] text-[12px] font-medium text-gray-800 truncate">
                To: {email.recipient}
              </div>

              <div className="flex-1 flex items-center min-w-0">
                <span
                  className={`rounded-full px-2.5 py-1 text-[10px] ${
                    email.status === "SENT"
                      ? "bg-[#f1f3f4] text-gray-500"
                      : "bg-red-50 text-red-500"
                  }`}
                >
                  {email.status === "SENT"
                    ? "Sent"
                    : "Failed"}
                </span>

                <span className="ml-2 text-[12px] font-medium text-gray-800">
                  {email.subject}
                </span>

                <span className="ml-1 text-[11px] text-gray-400 truncate">
                  - {email.body}
                </span>
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                }}
                className="text-gray-300 hover:text-gray-500"
              >
                <Star size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Sent;