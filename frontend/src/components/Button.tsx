import type { ButtonHTMLAttributes } from "react";

const styles = {
  primary: "bg-[#00b341] text-white hover:bg-[#00a33b]",
  secondary: "border border-gray-200 text-gray-600 hover:bg-gray-50",
};

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof styles;
}

const Button = ({ variant = "primary", className = "", ...props }: Props) => (
  <button
    type="button"
    className={`h-9 px-4 rounded-lg text-xs font-medium disabled:opacity-50 ${styles[variant]} ${className}`}
    {...props}
  />
);

export default Button;
