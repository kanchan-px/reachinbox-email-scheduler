import { useEffect, useRef, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import {
  ArrowLeft,
  Paperclip,
  Send,
  Clock3,
  X,
} from "lucide-react";

import api from "../api";
import type { User } from "../types";

const Compose = () => {
  const { user } = useOutletContext<{ user: User }>();
  const navigate = useNavigate();

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [senderId, setSenderId] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [recipients, setRecipients] = useState("");

  const [file, setFile] = useState<File | null>(null);
  const [recipientCount, setRecipientCount] = useState(0);

  const [sendLater, setSendLater] = useState(false);
  const [scheduledAt, setScheduledAt] = useState("");

  const [minimumDelay, setMinimumDelay] = useState("0");
  const [hourlyLimit, setHourlyLimit] = useState("100");

  const [loading, setLoading] = useState(false);

  // Fetch sender
  useEffect(() => {
    const fetchSender = async () => {
      try {
        const response = await api.get(
          `/senders/${user.id}`
        );

        setSenderId(response.data.sender.id);
      } catch (error) {
        console.error(
          "Failed to fetch sender:",
          error
        );
      }
    };

    fetchSender();
  }, [user.id]);

  // Parse uploaded file
  const handleFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const selectedFile = e.target.files?.[0];

    if (!selectedFile) return;

    setFile(selectedFile);

    const text = await selectedFile.text();

    const emails = text
      .split(/[\n,]+/)
      .map((email) => email.trim().toLowerCase())
      .filter((email) =>
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      );

    setRecipientCount(
      [...new Set(emails)].length
    );
  };

  const removeFile = () => {
    setFile(null);
    setRecipientCount(0);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSchedule = async () => {
    if (!subject || !body || !senderId) {
      alert("Please fill subject and message.");
      return;
    }

    if (!file && !recipients.trim()) {
      alert("Please add at least one recipient.");
      return;
    }

    if (sendLater && !scheduledAt) {
      alert("Please select a start time.");
      return;
    }

    try {
      setLoading(true);

      const startTime = sendLater
        ? new Date(scheduledAt).toISOString()
        : new Date().toISOString();

      // CSV / TXT
      if (file) {
        const formData = new FormData();

        formData.append("file", file);
        formData.append("subject", subject);
        formData.append("body", body);
        formData.append("scheduledAt", startTime);
        formData.append("userId", user.id);
        formData.append("senderId", senderId);
        formData.append(
          "minimumDelaySeconds",
          minimumDelay
        );
        formData.append(
          "hourlyLimit",
          hourlyLimit
        );

        const response = await api.post(
          "/recipients/upload-and-schedule",
          formData
        );

        alert(
          `${response.data.count} email(s) scheduled successfully!`
        );

        navigate("/dashboard");
        return;
      }

      // Manual recipients
      const emailList = recipients
        .split(/[\n,]+/)
        .map((email) => email.trim())
        .filter(Boolean);

      for (const recipient of emailList) {
        await api.post("/emails/schedule", {
          recipient,
          subject,
          body,
          scheduledAt: startTime,
          userId: user.id,
          senderId,
          minimumDelaySeconds:
            Number(minimumDelay),
          hourlyLimit: Number(hourlyLimit),
        });
      }

      alert(
        `${emailList.length} email(s) scheduled successfully!`
      );

      navigate("/dashboard");
    } catch (error) {
      console.error(
        "Failed to schedule email:",
        error
      );

      alert("Failed to schedule email.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="h-[68px] border-b border-gray-100 flex items-center px-8">
        <button
          onClick={() => navigate("/dashboard")}
          className="mr-4 text-gray-400 hover:text-gray-700"
        >
          <ArrowLeft size={17} />
        </button>

        <h1 className="text-[17px] font-semibold text-gray-800">
          Compose
        </h1>
      </div>

      {/* Main */}
      <div className="max-w-[900px] mx-auto px-8 py-8">
        {/* To */}
        <div className="border-b border-gray-200 pb-4">
          <div className="flex items-center">
            <span className="w-[70px] text-[12px] text-gray-400">
              To
            </span>

            <input
              value={recipients}
              onChange={(e) => {
                setRecipients(e.target.value);

                const emails = e.target.value
                  .split(/[\n,]+/)
                  .map((email) => email.trim())
                  .filter(Boolean);

                setRecipientCount(emails.length);
              }}
              placeholder="Enter email addresses"
              className="flex-1 outline-none text-[13px] text-gray-700 placeholder:text-gray-400"
            />
          </div>
        </div>

        {/* Uploaded file */}
        {file && (
          <div className="mt-4 flex items-center justify-between border border-gray-200 rounded-[10px] px-4 py-3">
            <div>
              <p className="text-[12px] font-medium text-gray-700">
                {file.name}
              </p>

              <p className="text-[10px] text-gray-400 mt-1">
                {recipientCount} recipients found
              </p>
            </div>

            <button
              onClick={removeFile}
              className="text-gray-400 hover:text-red-500"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {/* Subject */}
        <div className="border-b border-gray-200 py-4">
          <div className="flex items-center">
            <span className="w-[70px] text-[12px] text-gray-400">
              Subject
            </span>

            <input
              value={subject}
              onChange={(e) =>
                setSubject(e.target.value)
              }
              placeholder="Subject"
              className="flex-1 outline-none text-[13px] text-gray-700 placeholder:text-gray-400"
            />
          </div>
        </div>

        {/* Body */}
        <div className="pt-5">
          <textarea
            value={body}
            onChange={(e) =>
              setBody(e.target.value)
            }
            placeholder="Write your message..."
            className="w-full h-[280px] resize-none outline-none text-[13px] leading-6 text-gray-700 placeholder:text-gray-400"
          />
        </div>

        {/* Scheduling panel */}
        {sendLater && (
          <div className="border border-gray-200 rounded-[12px] p-5 mb-6">
            <div className="flex items-center justify-between mb-5">
              <div>
                <p className="text-[13px] font-medium text-gray-800">
                  Send later
                </p>

                <p className="text-[11px] text-gray-400 mt-1">
                  Choose when your emails should start sending.
                </p>
              </div>

              <button
                onClick={() => setSendLater(false)}
                className="text-gray-400 hover:text-gray-700"
              >
                <X size={15} />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] text-gray-500 mb-2">
                  Start time
                </label>

                <input
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) =>
                    setScheduledAt(e.target.value)
                  }
                  className="w-full h-[40px] border border-gray-200 rounded-[8px] px-3 text-[11px] outline-none focus:border-green-500"
                />
              </div>

              <div>
                <label className="block text-[11px] text-gray-500 mb-2">
                  Delay between emails
                </label>

                <div className="flex items-center border border-gray-200 rounded-[8px] h-[40px] px-3">
                  <input
                    type="number"
                    min="0"
                    value={minimumDelay}
                    onChange={(e) =>
                      setMinimumDelay(e.target.value)
                    }
                    className="w-full outline-none text-[11px]"
                  />

                  <span className="text-[10px] text-gray-400">
                    sec
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-gray-500 mb-2">
                  Hourly limit
                </label>

                <input
                  type="number"
                  min="1"
                  value={hourlyLimit}
                  onChange={(e) =>
                    setHourlyLimit(e.target.value)
                  }
                  className="w-full h-[40px] border border-gray-200 rounded-[8px] px-3 text-[11px] outline-none focus:border-green-500"
                />
              </div>
            </div>
          </div>
        )}

        {/* Bottom toolbar */}
        <div className="border-t border-gray-100 pt-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            {/* Upload */}
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.txt"
              className="hidden"
              onChange={handleFileChange}
            />

            <button
              type="button"
              onClick={() =>
                fileInputRef.current?.click()
              }
              className="text-gray-400 hover:text-gray-700"
              title="Upload recipients"
            >
              <Paperclip size={17} />
            </button>

            {/* Send Later */}
            <button
              type="button"
              onClick={() =>
                setSendLater(!sendLater)
              }
              className={`flex items-center gap-2 text-[11px] ${
                sendLater
                  ? "text-green-600"
                  : "text-gray-400"
              } hover:text-green-600`}
            >
              <Clock3 size={15} />

              {sendLater
                ? "Send later enabled"
                : "Send later"}
            </button>

            {recipientCount > 0 && !file && (
              <span className="text-[10px] text-gray-400">
                {recipientCount} recipients
              </span>
            )}
          </div>

          {/* Schedule */}
          <button
            onClick={handleSchedule}
            disabled={loading}
            className="h-[40px] px-6 rounded-[9px] bg-[#00b341] text-white text-[12px] font-medium flex items-center gap-2 hover:bg-[#00a33b] disabled:opacity-50"
          >
            <Send size={14} />

            {loading
              ? "Scheduling..."
              : sendLater
              ? "Schedule"
              : "Send now"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Compose;