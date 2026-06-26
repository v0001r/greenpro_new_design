import { Lightbulb } from 'lucide-react';
import { cn } from '@/lib/cn';

export function RegistrationReviewTip({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'flex gap-2 rounded-md border border-warning/30 bg-warning-soft px-3 py-2 text-xs leading-snug text-warning-foreground',
        className
      )}
    >
      <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
      <p>
        <span className="font-semibold">Tip:</span> Please review all the information carefully.
        Once you click <span className="font-semibold">Final Submit</span>, you will not be able to
        edit or revert the data.
      </p>
    </div>
  );
}
