import { Box, TextField, Typography } from "@mui/material";

export default function PharmacistInfoStep({ data, updateField }) {
  return (
    <Box>

      <Typography variant="h6" mb={3}>
        اطلاعات داروساز
      </Typography>

      <TextField
        fullWidth
        label="نام"
        margin="normal"
        value={data.first_name}
        onChange={(e) =>
          updateField("first_name", e.target.value)
        }
      />

      <TextField
        fullWidth
        label="نام خانوادگی"
        margin="normal"
        value={data.last_name}
        onChange={(e) =>
          updateField("last_name", e.target.value)
        }
      />

      <TextField
        fullWidth
        label="شماره تماس"
        margin="normal"
        value={data.phone_number}
        onChange={(e) =>
          updateField("phone_number", e.target.value)
        }
      />

      <TextField
        fullWidth
        label="کد ملی"
        margin="normal"
        value={data.national_code}
        onChange={(e) =>
          updateField("national_code", e.target.value)
        }
      />

    </Box>
  );
}
