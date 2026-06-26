export function Loader() {
  return (
    <div className="flex flex-col items-center justify-center gap-3">
      <div className="relative h-10 w-10">
        <div className="absolute inset-0 animate-spin-slow">
          {Array.from({ length: 12 }).map((_, index) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: static map
              key={index}
              className="absolute left-1/2 top-1/2 h-2 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-b from-[#28a745] to-[#a7f3d0] opacity-40"
              style={{
                transform: `translate(-50%, -50%) rotate(${index * 30}deg) translateY(-12px)`,
                opacity: 0.25 + (index / 12) * 0.75,
              }}
            />
          ))}
        </div>
      </div>
      <p className="text-sm font-medium text-gray-600 dark:text-gray-300">
        Loading data, please wait...
      </p>
    </div>
  );
}

