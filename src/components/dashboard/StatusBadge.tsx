import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  status: "delivered" | "en-route" | "idle" | "maintenance" | "delayed";
  className?: string;
}

const StatusBadge = ({ status, className }: StatusBadgeProps) => {
  const getStatusConfig = () => {
    switch (status) {
      case "delivered":
        return {
          bg: "bg-success/10",
          text: "text-success",
          label: "Delivered"
        };
      case "en-route":
        return {
          bg: "bg-info/10",
          text: "text-info",
          label: "En Route"
        };
      case "idle":
        return {
          bg: "bg-muted",
          text: "text-muted-foreground",
          label: "Idle"
        };
      case "maintenance":
        return {
          bg: "bg-warning/10",
          text: "text-warning",
          label: "Maintenance"
        };
      case "delayed":
        return {
          bg: "bg-danger/10",
          text: "text-danger",
          label: "Delayed"
        };
      default:
        return {
          bg: "bg-muted",
          text: "text-muted-foreground",
          label: "Unknown"
        };
    }
  };

  const config = getStatusConfig();

  return (
    <span className={cn(
      "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium",
      config.bg,
      config.text,
      className
    )}>
      <div className={cn("w-1.5 h-1.5 rounded-full mr-1.5", config.text.replace("text-", "bg-"))} />
      {config.label}
    </span>
  );
};

export default StatusBadge;