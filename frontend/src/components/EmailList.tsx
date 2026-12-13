import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import api, { errorMessage } from "../api";
import { usePolling } from "../hooks/usePolling";
import type { Email, View } from "../types";
import Button from "./Button";
import StatusBadge from "./StatusBadge";

const PAGE_SIZE = 50;

const timeOf = (email: Email, view: View) =>
  new Date(view === "scheduled" ? email.scheduledAt : (email.sentAt ?? email.updatedAt)).toLocaleString();

/** Used by both tabs; only the data source and the time column differ. */
const EmailList = ({ view }: { view: View }) => {
  const navigate = useNavigate();
  const [emails, setEmails] = useState<Email[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Wait until typing pauses before searching.
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const [request, setRequest] = useState(0);
  const load = useCallback(() => setRequest((n) => n + 1), []);
  usePolling(load);

  useEffect(() => {
    let current = true; // ignore a slow response that has been superseded
    const call = query
      ? api.get("/emails/search", { params: { q: query, view, page, limit: PAGE_SIZE } })
      : api.get(`/emails/${view}`, { params: { page, limit: PAGE_SIZE } });

    call
      .then((r) => {
        if (!current) return;
        setEmails(r.data.emails);
        setTotal(r.data.total ?? r.data.emails.length);
        setError("");
      })
      .catch((e) => current && setError(errorMessage(e)))
      .finally(() => current && setLoading(false));

    return () => {
      current = false;
    };
  }, [view, page, query, request]);

  const hasNext = query ? emails.length === PAGE_SIZE : page * PAGE_SIZE < total;

  return (
    <div className="p-6">
      <div className="flex gap-2 mb-4">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search"
          className="flex-1 max-w-md h-9 rounded-full bg-[#f4f6f5] px-4 text-xs outline-none"
        />
        <Button variant="secondary" onClick={load}>
          Refresh
        </Button>
      </div>

      {error && <p role="alert" className="mb-3 text-xs text-red-500">{error}</p>}

      {loading ? (
        <p className="text-sm text-gray-400">Loading {view} emails...</p>
      ) : emails.length === 0 ? (
        !error && <p className="text-sm text-gray-400">{query ? `No matching ${view} emails.` : `No ${view} emails.`}</p>
      ) : (
        <table className="w-full text-left text-xs">
          <thead className="text-gray-400 border-b border-gray-200">
            <tr>
              <th className="py-2 font-normal">Email</th>
              <th className="font-normal">Subject</th>
              <th className="font-normal">{view === "scheduled" ? "Scheduled time" : "Sent time"}</th>
              <th className="font-normal">Status</th>
            </tr>
          </thead>
          <tbody>
            {emails.map((email) => (
              <tr
                key={email.id}
                onClick={() => navigate(`/emails/${email.id}`)}
                className="border-b border-gray-100 cursor-pointer hover:bg-gray-50"
              >
                <td className="py-3 pr-3">{email.recipient}</td>
                <td className="pr-3">{email.subject}</td>
                <td className="pr-3 whitespace-nowrap">{timeOf(email, view)}</td>
                <td>
                  <StatusBadge status={email.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {(page > 1 || hasNext) && (
        <div className="flex gap-2 mt-4">
          <Button variant="secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>
            Previous
          </Button>
          <Button variant="secondary" disabled={!hasNext} onClick={() => setPage(page + 1)}>
            Next
          </Button>
        </div>
      )}
    </div>
  );
};

export default EmailList;
