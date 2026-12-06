import { forwardRef, useCallback, useRef, type InputHTMLAttributes } from "react";

import { type LucideIcon } from "lucide-react";

import { inputClass } from "../../utils/inputClass";

type CustomDatePickerProps = InputHTMLAttributes<HTMLInputElement> & {
  icon?: LucideIcon;
  error?: string;
};

const CustomDatePicker = forwardRef<HTMLInputElement, CustomDatePickerProps>(({
  icon,
  error,
  className = "",
  ...props
}, ref) => {
  const Icon = icon;
  const dateRef = useRef<HTMLInputElement | null>(null);

  // Merge internal ref and React Hook Form ref.
  const mergedRef = useCallback(
    (element: HTMLInputElement | null) => {
      dateRef.current = element;

      if (typeof ref === "function") {
        ref(element);
      } else if (ref) {
        ref.current = element;
      }
    },
    [ref],
  );

  const handleOpenPicker = () => {
    const input = dateRef.current;

    if (!input || input.disabled || input.readOnly) return;

    input.focus();

    if (typeof input.showPicker === "function") {
      input.showPicker();
    }
  };

  return (
    <div className="relative">
      {Icon && (
        <button
          type="button"
          onClick={handleOpenPicker}
          disabled={props.disabled || props.readOnly}
          aria-label="Open date picker"
          className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 cursor-pointer disabled:cursor-not-allowed"
        >
          <Icon size={18} color="#717781" />
        </button>
      )}

      <input
        {...props}
        ref={mergedRef}
        type="date"
        className={`${Icon ? "pl-9 [&::-webkit-calendar-picker-indicator]:hidden appearance-none" : ""} ${className} ${inputClass(
          error,
        )}`}
      />
    </div>
  );
});

export default CustomDatePicker;
