'use client';


export type SingleFileUploadZoneProps = {
  label?: string;
  hint?: string;
  accept?: string;
  value: File | null;
  onChange: (file: File | null) => void;
  disabled?: boolean;
  error?: string | null;
  validateFile?: (file: File) => string | null | undefined;
  id?: string;
};

export default function SingleFileUploadZone({
  label,
  hint,
  accept,
  value,
  onChange,
  disabled = false,
  error,
  validateFile,
  id,
}: SingleFileUploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [pickError, setPickError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const displayedError = error || pickError;

  const applyFile = useCallback(
    (file: File | null) => {
      if (!file) {
        setPickError(null);
        onChange(null);
        return;
      }
      const validationError = validateFile?.(file);
      if (validationError) {
        setPickError(validationError);
        onChange(null);
        return;
      }
      setPickError(null);
      onChange(file);
    },
    [onChange, validateFile]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      if (disabled) return;
      const file = e.dataTransfer.files?.[0] ?? null;
      applyFile(file);
    },
    [applyFile, disabled]
  );

  return (
    <UploadZoneShell
      label={label}
      hint={hint}
      disabled={disabled}
      isDragging={isDragging}
      error={displayedError}
      onActivate={() => inputRef.current?.click()}
      onBrowse={() => inputRef.current?.click()}
      onDragEnter={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!disabled) setIsDragging(true);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!disabled) setIsDragging(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
      }}
      onDrop={handleDrop}
      secondaryContent={
        value ? (
          <p className="text-sm font-medium text-foreground">
            <span className="text-muted-foreground">Selected: </span>
            {value.name}
          </p>
        ) : undefined
      }
    >
      <input
        ref={inputRef}
        id={id}
        type="file"
        className="hidden"
        accept={accept}
        disabled={disabled}
        onChange={(e) => {
          const file = e.target.files?.[0] ?? null;
          applyFile(file);
          e.currentTarget.value = '';
        }}
      />
    </UploadZoneShell>
  );
}
