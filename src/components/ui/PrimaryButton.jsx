import { Button } from "@mui/material";

export default function PrimaryButton({
  children,
  onClick,
  type = "button",
  fullWidth = false
}) {
  return (
    <Button
      variant="contained"
      onClick={onClick}
      type={type}
      fullWidth={fullWidth}
    >
      {children}
    </Button>
  );
}
