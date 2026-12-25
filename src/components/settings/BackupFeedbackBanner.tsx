export interface BackupFeedback {
  type: "success" | "error";
  message: string;
}

export function BackupFeedbackBanner({ feedback }: { feedback: BackupFeedback | null }) {
  if (!feedback) return null;
  const style = feedback.type === "success"
    ? "bg-success/10 border-success/30 text-success"
    : "bg-danger/10 border-danger/30 text-danger";
  return (
    <div role={feedback.type === "error" ? "alert" : "status"} className={`rounded-xl border p-3.5 text-xs font-medium ${style}`}>
      {feedback.message}
    </div>
  );
}
