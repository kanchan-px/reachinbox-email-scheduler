import type { ReactNode } from "react";

export const inputClass =
  "w-full border border-gray-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-green-500";

const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="block">
    <span className="block text-[11px] text-gray-500 mb-1">{label}</span>
    {children}
  </label>
);

export default Field;
