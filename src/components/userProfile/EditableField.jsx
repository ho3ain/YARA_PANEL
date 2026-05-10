import { useState } from "react";
import { Box, Button, TextField, Typography } from "@mui/material";

export default function EditableField({
  label,
  value,
  onSave,
}) {
  const [editing, setEditing] = useState(false);
  const [localValue, setLocalValue] = useState(value || "");

  const handleSave = async () => {
    await onSave(localValue);
    setEditing(false);
  };

  return (
    <Box sx={{ mb: 2, display: "flex", alignItems: "center", gap: 2 }}>
      <Box sx={{ width: 180 }}>
        <Typography fontWeight={600}>{label}</Typography>
      </Box>

      {!editing ? (
        <>
          <Typography sx={{ flex: 1 }}>
            {value || "ثبت نشده"}
          </Typography>

          <Button size="small" onClick={() => setEditing(true)}>
            ویرایش
          </Button>
        </>
      ) : (
        <>
          <TextField
            size="small"
            value={localValue}
            onChange={(e) => setLocalValue(e.target.value)}
            sx={{ flex: 1 }}
          />

          <Button size="small" onClick={handleSave}>
            ذخیره
          </Button>

          <Button
            size="small"
            onClick={() => {
              setLocalValue(value || "");
              setEditing(false);
            }}
          >
            انصراف
          </Button>
        </>
      )}
    </Box>
  );
}
