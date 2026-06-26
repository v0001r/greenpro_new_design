import { Loader } from "@/components/ui/Loader";

export default function DashboardLoading() {
  return (
    <div className="flex w-full flex-1 flex-col items-center justify-center">
      <Loader />
    </div>
  );
}
