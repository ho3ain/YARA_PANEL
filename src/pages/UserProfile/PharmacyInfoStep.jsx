import { Box, TextField, Typography } from "@mui/material";

export default function PharmacyInfoStep({ data, updateField }) {
  return (
    <Box>

      <Typography variant="h6" mb={3}>
        اطلاعات داروخانه
      </Typography>

      <TextField
        fullWidth
        label="نام داروخانه"
        margin="normal"
        value={data.pharmacy_name}
        onChange={(e) =>
          updateField("pharmacy_name", e.target.value)
        }
      />

      <TextField
        fullWidth
        label="تلفن داروخانه"
        margin="normal"
        value={data.pharmacy_phone}
        onChange={(e) =>
          updateField("pharmacy_phone", e.target.value)
        }
      />

      <TextField
        fullWidth
        label="شماره پروانه"
        margin="normal"
        value={data.license_number}
        onChange={(e) =>
          updateField("license_number", e.target.value)
        }
      />

      <TextField
        fullWidth
        label="آدرس"
        margin="normal"
        value={data.address}
        onChange={(e) =>
          updateField("address", e.target.value)
        }
      />

      <TextField
        fullWidth
        label="کد پستی"
        margin="normal"
        value={data.postal_code}
        onChange={(e) =>
          updateField("postal_code", e.target.value)
        }
      />

    </Box>
  );
}
