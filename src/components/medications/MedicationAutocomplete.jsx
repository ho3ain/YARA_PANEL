import { useState } from "react";
import { TextField, CircularProgress, Autocomplete } from "@mui/material";
import { searchMedications } from "../../api/prescriptionApi";

export default function MedicationAutocomplete({
  value,
  onChange,
}) {
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (query) => {
    if (!query || query.length < 2) return;

    try {
      setLoading(true);

      const res = await searchMedications(query);

      setOptions(res.data?.items || res.data || []);
    } catch (error) {
      console.error(
        "Medication search failed",
        error instanceof Error ? error.message : "Unknown error",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Autocomplete
      options={options}
      loading={loading}
      getOptionLabel={(option) =>
        option.name
          ? `${option.name} ${option.strength || ""}`
          : ""
      }
      onInputChange={(e, value) => handleSearch(value)}
      onChange={(e, newValue) => {
        onChange(newValue);
      }}
      renderInput={(params) => (
        <TextField
          {...params}
          label="Search Medication"
          size="small"
          InputProps={{
            ...params.InputProps,
            endAdornment: (
              <>
                {loading ? (
                  <CircularProgress size={18} />
                ) : null}
                {params.InputProps.endAdornment}
              </>
            ),
          }}
        />
      )}
    />
  );
}
