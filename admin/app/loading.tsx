import { Loader } from "@/components/ui/Loader";

export default function RootLoading() {
  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center">
      <Loader />
    </div>
  );
}

