import { useCallback, useState } from "react";
import api, { API_URL, errorMessage } from "../api";
import { usePolling } from "../hooks/usePolling";
import type { SlackStatus } from "../types";
import Button from "./Button";

const SlackButton = () => {
  const [status, setStatus] = useState<SlackStatus | null>(null);

  const load = useCallback(() => {
    api.get<SlackStatus>("/slack/status").then((r) => setStatus(r.data)).catch(() => {});
  }, []);
  usePolling(load, 15000);

  const disconnect = async () => {
    try {
      await api.delete("/slack");
      load();
    } catch (error) {
      alert(errorMessage(error));
    }
  };

  if (!status?.connected) {
    return (
      <Button variant="secondary" className="w-full" onClick={() => window.location.assign(`${API_URL}/slack/oauth`)}>
        Connect Slack
      </Button>
    );
  }

  return (
    <div>
      <p className="text-[11px] text-green-600 mb-1">Slack connected: {status.teamName}</p>
      <Button variant="secondary" className="w-full" onClick={disconnect}>
        Disconnect Slack
      </Button>
    </div>
  );
};

export default SlackButton;
