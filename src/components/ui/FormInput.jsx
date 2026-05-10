import { TextField } from "@mui/material";

export default function FormInput({
  label,
  name,
  value,
  onChange,
  type = "text",
  required = false
}) {
  return (
    <TextField
      label={label}
      name={name}
      value={value}
      onChange={onChange}
      type={type}
      required={required}
      fullWidth
      margin="normal"
    />
  );
}
