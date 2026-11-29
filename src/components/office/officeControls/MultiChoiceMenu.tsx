import { Fragment } from "react";
import { useViewport } from "../../../lib/viewport";
import {
  Dropdown,
  DropdownGroup,
  DropdownItem,
  type DropdownWidth,
} from "../../dropdown";
import type { ControlOption } from "./types";

// a picker for printed prayers that can be combined; rows stay open so the
// reader can toggle several before leaving the menu
export function MultiChoiceMenu({
  values,
  options,
  onToggle,
  label,
  accessibilityLabel,
  fullWidth = false,
}: {
  values: string[];
  options: readonly ControlOption[];
  onToggle: (id: string) => void;
  label: string;
  accessibilityLabel: string;
  fullWidth?: boolean;
}) {
  const { compact } = useViewport();
  const width: DropdownWidth = fullWidth ? "full" : compact ? 210 : 260;
  const trigger =
    values.length === 0
      ? `${label}: None`
      : values.length === options.length
        ? `${label}: All`
        : `${label} (${values.length})`;

  let lastGroup: string | undefined;
  return (
    <Dropdown
      triggerLabel={trigger}
      accessibilityLabel={accessibilityLabel}
      width={width}
    >
      {options.map((option) => {
        const header =
          option.group && option.group !== lastGroup ? option.group : undefined;
        const afterGroup = header !== undefined && lastGroup !== undefined;
        lastGroup = option.group;
        return (
          <Fragment key={option.id}>
            {header ? (
              <DropdownGroup label={header} afterGroup={afterGroup} />
            ) : null}
            <DropdownItem
              label={option.menuLabel ?? option.label}
              selected={values.includes(option.id)}
              disabled={option.disabled}
              keepOpen
              onPress={() => onToggle(option.id)}
            />
          </Fragment>
        );
      })}
    </Dropdown>
  );
}
