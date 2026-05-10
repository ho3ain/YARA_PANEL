import {
  TextField,
  MenuItem
} from "@mui/material";

export default function FormSelect({
  label,
  value,
  onChange,
  options
}) {
  return (
    <TextField
      select
      label={label}
      value={value}
      onChange={onChange}
      fullWidth
      margin="normal"
    >
      {options.map((opt) => (
        <MenuItem
          key={opt.value}
          value={opt.value}
        >
          {opt.label}
        </MenuItem>
      ))}
    </TextField>
  );
}
