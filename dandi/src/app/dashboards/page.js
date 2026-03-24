import DashboardsClient from "./DashboardsClient";

export const metadata = {
  title: "API keys · Dandi",
  description: "Manage API keys",
};

export default function DashboardsPage() {
  return (
    <div className="min-h-full flex flex-col bg-zinc-50 dark:bg-black">
      <DashboardsClient />
    </div>
  );
}
