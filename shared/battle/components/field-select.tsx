/*
 * ABSOLUTE BEGINNER GUIDE
 * File: shared/battle/components/field-select.tsx
 *
 * This is a React component. A component is a function that returns JSX,
 * which is HTML-like syntax. Props are inputs from a parent. State is data React
 * remembers. Calling a state setter makes React calculate the visible UI again.
 */
/** Labeled fixed-option select shared by battle-state editors. */
// This imports a component, hook, icon, type, or helper used in this file.
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/primitives/select";

export function FieldSelect({ label, value, options, onChange }: {
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}) {
  // Return the JSX below. React converts this description into the visible interface.
  return (
    <label className="field-select">
      {/* Render a small inline text value or icon wrapper. */}
      <span>{label}</span>
      {/* Render the Select component and pass the listed values through props. */}
      <Select value={value} onValueChange={onChange}>
        {/* Render the SelectTrigger component and pass the listed values through props. */}
        <SelectTrigger><SelectValue /></SelectTrigger>
        {/* Render the SelectContent component and pass the listed values through props. */}
        <SelectContent>{options.map((option) => <SelectItem value={option.value} key={option.value}>{option.label}</SelectItem>)}</SelectContent>
      </Select>
    </label>
  );
}

