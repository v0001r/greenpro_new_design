"use client";

import { useState } from "react";
import { FiEye, FiEyeOff, FiLock } from "react-icons/fi";
import { cn } from "@/lib/cn";

interface PasswordInputProps {
  label: string;
  required?: boolean;
  placeholder?: string;
  name?: string;
  /** Optional extra class for the input (e.g. auth screen light blue bg) */
  inputClassName?: string;
  /** Shown below the field (e.g. validation) */
  error?: string;
}

const defaultInputClass =
  "w-full rounded-lg border border-gray-200 bg-white px-4 py-3 pl-10 pr-10 text-base text-gray-800 outline-none transition-colors placeholder:text-gray-400 focus:border-gray-300 focus:ring-1 focus:ring-gray-300 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-gray-600 dark:focus:ring-gray-600";

export function PasswordInput({
  label,
  required = false,
  placeholder = "Enter your password",
  name = "password",
  inputClassName,
  error,
  className,
  disabled,
  ...rest
}: PasswordInputProps & React.InputHTMLAttributes<HTMLInputElement>) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label
        htmlFor={name}
        className="block text-sm font-medium text-gray-700 dark:text-gray-300"
      >
        {label}
        {required ? <span className="ml-1 text-red-500">*</span> : null}
      </label>
      <div className="relative">
        <FiLock
          className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400"
          size={20}
        />
        <input
          id={name}
          name={name}
          type={showPassword ? "text" : "password"}
          placeholder={placeholder}
          disabled={disabled}
          className={cn(
            defaultInputClass,
            inputClassName,
            disabled && "cursor-not-allowed opacity-60"
          )}
          {...rest}
        />
        <button
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          disabled={disabled}
          className={cn(
            "absolute right-3 top-1/2 -translate-y-1/2 flex items-center justify-center rounded p-1 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300",
            disabled
              ? "cursor-not-allowed opacity-50"
              : "cursor-pointer"
          )}
          aria-label={showPassword ? "Hide password" : "Show password"}
          tabIndex={-1}
        >
          {showPassword ? (
            <FiEyeOff size={20} />
          ) : (
            <FiEye size={20} />
          )}
        </button>
      </div>
      {error ? (
        <p className="text-sm font-medium text-red-600 dark:text-red-400">{error}</p>
      ) : null}
    </div>
  );
}
