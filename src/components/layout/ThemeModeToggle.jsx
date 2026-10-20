import { useState } from "react";
import { IconButton, Menu, MenuItem, ListItemIcon, ListItemText } from "@mui/material";
import LightModeIcon from "@mui/icons-material/LightMode";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import SettingsBrightnessIcon from "@mui/icons-material/SettingsBrightness";
import CheckIcon from "@mui/icons-material/Check";

import { useThemeMode } from "../../app/DesignSystemProvider";

const OPTIONS = [
  { value: "light", label: "روشن", Icon: LightModeIcon },
  { value: "dark", label: "تیره", Icon: DarkModeIcon },
  { value: "system", label: "پیش‌فرض سیستم", Icon: SettingsBrightnessIcon },
];

/**
 * Color-mode picker (روشن / تیره / سیستم). Renders nothing outside
 * DesignSystemProvider so shell primitives stay mountable in isolation.
 */
export default function ThemeModeToggle() {
  const themeMode = useThemeMode();
  const [anchorEl, setAnchorEl] = useState(null);

  if (!themeMode) return null;
  const { mode, resolvedMode, setMode } = themeMode;
  const open = Boolean(anchorEl);

  const handleSelect = (value) => {
    setMode(value);
    setAnchorEl(null);
  };

  return (
    <>
      <IconButton
        onClick={(event) => setAnchorEl(event.currentTarget)}
        aria-label="حالت نمایش روشن و تیره"
        aria-haspopup="menu"
        aria-expanded={open ? "true" : undefined}
        title="حالت نمایش"
      >
        {resolvedMode === "dark" ? <DarkModeIcon /> : <LightModeIcon />}
      </IconButton>
      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={() => setAnchorEl(null)}
        aria-label="انتخاب حالت نمایش"
      >
        {OPTIONS.map(({ value, label, Icon }) => (
          <MenuItem
            key={value}
            selected={mode === value}
            onClick={() => handleSelect(value)}
          >
            <ListItemIcon>
              <Icon fontSize="small" />
            </ListItemIcon>
            <ListItemText>{label}</ListItemText>
            {mode === value && (
              <CheckIcon fontSize="small" sx={{ ml: 2 }} aria-hidden="true" />
            )}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
