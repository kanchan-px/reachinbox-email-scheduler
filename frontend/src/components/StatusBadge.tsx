import type { Email } from "../types";

const styles: Record<Email["status"], string> = {
  SCHEDULED: "bg-orange-50 text-orange-600",
  PROCESSING: "bg-blue-50 text-blue-600",
  SENT: "bg-green-50 text-green-600",
  FAILED: "bg-red-50 text-red-500",
};

const StatusBadge = ({ status }: { status: Email["status"] }) => (
  <span className={`rounded-full px-2.5 py-1 text-[10px] ${styles[status]}`}>{status.toLowerCase()}</span>
);

export default StatusBadge;
