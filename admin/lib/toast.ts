import toastLib from "react-hot-toast";

type ToastUpdateOptions = {
  render?: string;
  type?: "default" | "success" | "error" | "info" | "warning";
  isLoading?: boolean;
  autoClose?: number | false;
};

function updateToast(id: string, options: ToastUpdateOptions) {
  const message = options.render ?? "";
  const duration =
    options.autoClose === false ? Infinity : (options.autoClose ?? 4000);

  if (options.type === "success") {
    toastLib.success(message, { id, duration });
    return;
  }
  if (options.type === "error") {
    toastLib.error(message, { id, duration });
    return;
  }
  if (options.isLoading) {
    toastLib.loading(message, { id });
    return;
  }
  toastLib(message, { id, duration });
}

export const toast = Object.assign(
  (message: string) => toastLib(message),
  {
    success: toastLib.success,
    error: toastLib.error,
    info: (message: string) => toastLib(message),
    warn: (message: string) => toastLib(message, { icon: "⚠️" }),
    warning: (message: string) => toastLib(message, { icon: "⚠️" }),
    loading: toastLib.loading,
    dismiss: toastLib.dismiss,
    update: updateToast,
  },
);
