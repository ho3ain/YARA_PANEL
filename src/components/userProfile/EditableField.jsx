import { useState } from "react";
import { Box, Button, TextField, Typography } from "@mui/material";

/**
 * PHR Phase-3 — inline edit field with an HONEST save lifecycle:
 *  - while saving, the button reads «در حال ذخیره…» and BOTH buttons are
 *    disabled (no double-submit, §65);
 *  - the edit mode closes only AFTER onSave resolves — a rejected save keeps
 *    the field open with the entered value, so a failure is never presented
 *    as a success;
 *  - `readOnly` renders the value with no edit affordance (used for data the
 *    backend exposes but has no update capability — never a dead input).
 */
export default function EditableField({
  label,
  value,
  onSave,
  type = "text",
  helperText,
  readOnly = false,
  readOnlyNote,
}) {
  const [editing, setEditing] = useState(false);
  const [localValue, setLocalValue] = useState(value ?? "");
  const [saving, setSaving] = useState(false);

  const startEditing = () => {
    setLocalValue(value ?? "");
    setEditing(true);
  };

  const handleSave = async () => {
    if (saving) return; // double-submit guard
    setSaving(true);
    try {
      await onSave(localValue);
      setEditing(false);
    } catch {
      // The save handler has ALREADY surfaced the honest error (page-level
      // alert). Keeping the field open preserves the entered value — a
      // failed save is never presented as a success.
    } finally {
      setSaving(false);
    }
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
            {readOnly && readOnlyNote ? (
              <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                {readOnlyNote}
              </Typography>
            ) : null}
          </Typography>

          {!readOnly && (
            <Button size="small" onClick={startEditing}>
              ویرایش
            </Button>
          )}
        </>
      ) : (
        <>
          <TextField
            size="small"
            type={type}
            value={localValue}
            onChange={(e) => setLocalValue(e.target.value)}
            helperText={helperText}
            disabled={saving}
            sx={{ flex: 1 }}
          />

          <Button size="small" onClick={handleSave} disabled={saving}>
            {saving ? "در حال ذخیره…" : "ذخیره"}
          </Button>

          <Button
            size="small"
            disabled={saving}
            onClick={() => {
              setLocalValue(value ?? "");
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
