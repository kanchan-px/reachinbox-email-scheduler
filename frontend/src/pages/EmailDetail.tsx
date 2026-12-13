import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Clock3,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import api from "../api";
import type { Email } from "../types";

const EmailDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [email, setEmail] = useState<Email | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEmail = async () => {
      try {
        const response = await api.get(
          `/emails/${id}`
        );

        setEmail(response.data.email);
      } catch (error) {
        console.error(
          "Failed to fetch email:",
          error
        );
      } finally {
        setLoading(false);
      }
    };

    fetchEmail();
  }, [id]);

  if (loading) {
    return (
      <div className="p-8 text-sm text-gray-400">
        Loading email...
      </div>
    );
  }

  if (!email) {
    return (
      <div className="p-8">
        <p className="text-sm text-gray-500">
          Email not found.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="h-[68px] border-b border-gray-100 flex items-center px-8">
        <button
          onClick={() => navigate(-1)}
          className="mr-4 text-gray-400 hover:text-gray-700"
        >
          <ArrowLeft size={17} />
        </button>

        <h1 className="text-[17px] font-semibold text-gray-800">
          Email
        </h1>
      </div>

      <div className="max-w-[850px] mx-auto px-8 py-8">
        <h2 className="text-[20px] font-semibold text-gray-800">
          {email.subject}
        </h2>

        <div className="mt-5 flex items-center gap-3">
          <div className="text-[12px] text-gray-500">
            To:
          </div>

          <div className="text-[12px] font-medium text-gray-800">
            {email.recipient}
          </div>
        </div>

        <div className="mt-3 flex items-center gap-2">
          {email.status === "SENT" ? (
            <>
              <CheckCircle2
                size={14}
                className="text-green-500"
              />

              <span className="text-[11px] text-gray-500">
                Sent
              </span>

              {email.sentAt && (
                <span className="text-[11px] text-gray-400">
                  ·{" "}
                  {new Date(
                    email.sentAt
                  ).toLocaleString()}
                </span>
              )}
            </>
          ) : email.status === "FAILED" ? (
            <>
              <XCircle
                size={14}
                className="text-red-500"
              />

              <span className="text-[11px] text-red-500">
                Failed
              </span>
            </>
          ) : (
            <>
              <Clock3
                size={14}
                className="text-orange-400"
              />

              <span className="text-[11px] text-gray-500">
                Scheduled for{" "}
                {new Date(
                  email.scheduledAt
                ).toLocaleString()}
              </span>
            </>
          )}
        </div>

        <div className="border-t border-gray-100 mt-7 pt-7">
          <div className="text-[13px] leading-7 text-gray-700 whitespace-pre-wrap">
            {email.body}
          </div>
        </div>

        {email.previewUrl && (
          <a
            href={email.previewUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-7 inline-block text-[12px] text-green-600 underline"
          >
            View in Ethereal
          </a>
        )}

        {email.error && (
          <div className="mt-7 rounded-[10px] bg-red-50 px-4 py-3">
            <p className="text-[11px] text-red-500">
              {email.error}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default EmailDetail;