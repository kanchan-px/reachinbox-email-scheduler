import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import api, { errorMessage } from "../api";
import Button from "../components/Button";
import Field, { inputClass } from "../components/Field";
import type { Sender } from "../types";
import { parseRecipients } from "../utils/recipients";

const Compose = () => {
  const navigate = useNavigate();
  const fileInput = useRef<HTMLInputElement>(null);

  const [senders, setSenders] = useState<Sender[]>([]);
  const [senderId, setSenderId] = useState("");
  const [addingSender, setAddingSender] = useState(false);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [typed, setTyped] = useState("");
  const [file, setFile] = useState<{ name: string; text: string } | null>(null);
  const [startTime, setStartTime] = useState("");
  const [delay, setDelay] = useState("2");
  const [hourlyLimit, setHourlyLimit] = useState("100");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const recipients = useMemo(() => parseRecipients(`${typed} ${file?.text ?? ""}`), [typed, file]);

  // Submitting the same form twice (double click, retry after a lost response)
  // reuses the key, so the server schedules it only once.
  const lastRequest = useRef({ form: "", key: "" });
  const idempotencyKey = (form: string) => {
    if (lastRequest.current.form !== form) lastRequest.current = { form, key: crypto.randomUUID() };
    return lastRequest.current.key;
  };

  useEffect(() => {
    api
      .get<{ senders: Sender[] }>("/senders")
      .then((r) => {
        setSenders(r.data.senders);
        setSenderId(r.data.senders[0]?.id ?? "");
      })
      .catch((e) => setError(errorMessage(e)));
  }, []);

  const addSender = async () => {
    setAddingSender(true);
    try {
      const { data } = await api.post<{ sender: Sender }>("/senders", {});
      setSenders((list) => [...list, data.sender]);
      setSenderId(data.sender.id);
      setError("");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setAddingSender(false);
    }
  };

  const removeFile = () => {
    setFile(null);
    if (fileInput.current) fileInput.current.value = "";
  };

  const schedule = async () => {
    if (!senderId || !subject.trim() || !body.trim()) return setError("Sender, subject and body are required.");
    if (!recipients.length) return setError("Add at least one valid email address.");

    setSubmitting(true);
    setError("");
    try {
      const payload = {
        senderId,
        subject,
        body,
        recipients,
        scheduledAt: startTime ? new Date(startTime).toISOString() : undefined,
        minimumDelaySeconds: Number(delay) || 0,
        hourlyLimit: Number(hourlyLimit) || undefined,
      };
      await api.post("/emails/schedule", payload, {
        headers: { "Idempotency-Key": idempotencyKey(JSON.stringify(payload)) },
      });
      navigate("/dashboard");
    } catch (e) {
      setError(errorMessage(e));
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl p-6 flex flex-col gap-4">
      <h1 className="text-lg font-semibold">Compose New Email</h1>

      <div className="flex items-end gap-2">
        <div className="flex-1">
          <Field label="From">
            <select value={senderId} onChange={(e) => setSenderId(e.target.value)} className={inputClass}>
              {senders.map((sender) => (
                <option key={sender.id} value={sender.id}>{sender.email}</option>
              ))}
            </select>
          </Field>
        </div>
        <Button variant="secondary" onClick={addSender} disabled={addingSender}>
          {addingSender ? "Creating..." : "Add Ethereal sender"}
        </Button>
      </div>

      <Field label="To">
        <textarea value={typed} onChange={(e) => setTyped(e.target.value)} rows={2} className={inputClass} placeholder="a@example.com, b@example.com" />
      </Field>

      <div className="flex items-center gap-3 text-xs">
        <input
          ref={fileInput}
          type="file"
          accept=".csv,.txt"
          onChange={async (e) => {
            const selected = e.target.files?.[0];
            setFile(selected ? { name: selected.name, text: await selected.text() } : null);
          }}
        />
        {file && <Button variant="secondary" onClick={removeFile}>Remove file</Button>}
        <span className="text-gray-500">{recipients.length} email address(es) detected</span>
      </div>

      <Field label="Subject">
        <input value={subject} onChange={(e) => setSubject(e.target.value)} className={inputClass} />
      </Field>

      <Field label="Body">
        <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={8} className={inputClass} />
      </Field>

      <div className="grid grid-cols-3 gap-3">
        <Field label="Start time (blank = now)">
          <input type="datetime-local" value={startTime} onChange={(e) => setStartTime(e.target.value)} className={inputClass} />
        </Field>
        <Field label="Delay between emails (sec)">
          <input type="number" min="0" value={delay} onChange={(e) => setDelay(e.target.value)} className={inputClass} />
        </Field>
        <Field label="Hourly limit">
          <input type="number" min="1" value={hourlyLimit} onChange={(e) => setHourlyLimit(e.target.value)} className={inputClass} />
        </Field>
      </div>

      {error && <p role="alert" className="text-xs text-red-500">{error}</p>}

      <Button onClick={schedule} disabled={submitting} className="self-end">
        {submitting ? "Scheduling..." : "Schedule"}
      </Button>
    </div>
  );
};

export default Compose;
