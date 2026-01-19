import { PlayerStatus } from "../types";

const statusLabels: Record<PlayerStatus, string> = {
  idle: "Idle",
  streaming: "Streaming",
  done: "Done",
  error: "Error",
};

type StatusBadgeProps = {
  status: PlayerStatus;
};

const StatusBadge = ({ status }: StatusBadgeProps) => {
  return <span className={`status-badge status-${status}`}>{statusLabels[status]}</span>;
};

export default StatusBadge;
