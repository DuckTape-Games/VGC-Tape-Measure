/*
 * ABSOLUTE BEGINNER GUIDE
 * File: shared/ui/search-select.tsx
 *
 * This belongs to the shared kernel. More than one feature needs it, so it stays
 * independent from every feature. Shared code can be imported by features, but shared
 * code is not allowed to import feature code.
 */
/** App-level searchable select that gives every feature the same labeled control. */
// This imports a component, hook, icon, type, or helper used in this file.
import { useRef } from "react";
// This imports a component, hook, icon, type, or helper used in this file.
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from "@/shared/ui/primitives/combobox";

export function SearchSelect({ label, value, options, placeholder, emptyText, disabled, selectMatchOnEnter, formatOption = (option) => option, onChange }: {
  label: string;
  value: string | null;
  options: string[];
  placeholder: string;
  emptyText: string;
  disabled?: boolean;
  selectMatchOnEnter?: boolean;
  formatOption?: (option: string) => string;
  onChange: (value: string | null) => void;
}) {
  const anchorRef = useRef<HTMLLabelElement>(null);
  // Return the JSX below. React converts this description into the visible interface.
  return (
    <label className="set-field" ref={anchorRef}>
      {/* Render a small inline text value or icon wrapper. */}
      <span>{label}</span>
      {/* Render the searchable combobox container. */}
      <Combobox
        items={options}
        value={value}
        disabled={disabled}
        itemToStringLabel={formatOption}
        onValueChange={(nextValue) => onChange(nextValue ?? null)}
      >
        {/* Render the text field used to search combobox options. */}
        <ComboboxInput className="set-select" placeholder={placeholder} aria-label={label} showClear={Boolean(value)}
          onKeyDownCapture={selectMatchOnEnter ? (event) => {
            if (event.key !== "Enter" || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
            const input = event.currentTarget;
            if (input.getAttribute("aria-expanded") !== "true") return;
            // Use this input's visible results so Enter follows exactly the same filter as clicking.
            const list = input.ownerDocument.getElementById(input.getAttribute("aria-controls") ?? "");
            const choices = Array.from(list?.querySelectorAll<HTMLElement>('[role="option"]:not([aria-disabled="true"])') ?? []);
            const typed = input.value.trim().toLowerCase();
            const exact = choices.find((choice) => choice.textContent.trim().toLowerCase() === typed);
            const match = exact ?? (choices.length === 1 ? choices[0] : undefined);
            // Otherwise leave arrow-key selection and normal combobox behavior alone.
            if (!match) return;
            event.preventDefault();
            event.stopPropagation();
            match.click();
          } : undefined}
        />
        {/* Render the popup containing matching options. */}
        <ComboboxContent anchor={anchorRef} className="set-menu">
          {/* Render the ComboboxEmpty component and pass the listed values through props. */}
          <ComboboxEmpty>{emptyText}</ComboboxEmpty>
          {/* Render the list of matching combobox choices. */}
          <ComboboxList>
            {(option: string) => <ComboboxItem key={option} value={option} className="set-option">{formatOption(option)}</ComboboxItem>}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </label>
  );
}

