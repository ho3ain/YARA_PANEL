import { useState, useEffect, useRef } from "react";
import {
  Autocomplete,
  TextField,
  CircularProgress,
} from "@mui/material";

// تغییر نام import به تابعی که در فایل API شما موجود است
import { listMedications } from "../../api/medicationApi";

export default function MedicationSelector({ value, onChange }) {
  const [options, setOptions] = useState([]);
  const [inputValue, setInputValue] = useState("");
  const [loading, setLoading] = useState(false);

  const cache = useRef({});
  const debounceRef = useRef(null);

  const handleSearch = async (query) => {
    if (!query || query.length < 2) return;

    if (cache.current[query]) {
      setOptions(cache.current[query]);
      return;
    }

    try {
      setLoading(true);

      // استفاده از listMedications و ارسال کوئری به عنوان پارامتر
      const res = await listMedications({ 
        search: query,
        limit: 10 
      });

      // بر اساس ساختار ریسپانس شما (معمولاً res.data یا res.data.items)
      const items = res.data?.items || res.data || [];

      cache.current[query] = items;
      setOptions(items);
    } catch (err) {
      console.error("Medication search error", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      handleSearch(inputValue);
    }, 400);

    return () => clearTimeout(debounceRef.current);
  }, [inputValue]);

  return (
    <Autocomplete
      fullWidth
      options={options}
      loading={loading}
      // اطمینان از اینکه اگر فیلدها متفاوت بودند کد کرش نکند
      getOptionLabel={(option) =>
        `${option.name || ""} ${option.strength || ""} ${option.form || ""}`.trim()
      }
      filterOptions={(x) => x}
      value={value}
      onChange={(event, newValue) => onChange(newValue)}
      onInputChange={(event, newInputValue) => setInputValue(newInputValue)}
      renderInput={(params) => (
        <TextField
          {...params}
          label="Medication"
          placeholder="Search medication..."
          InputProps={{
            ...params.InputProps,
            endAdornment: (
              <>
                {loading ? <CircularProgress size={20} /> : null}
                {params.InputProps.endAdornment}
              </>
            ),
          }}
        />
      )}
      renderOption={(props, option) => (
        <li {...props}>
          <div className="flex flex-col">
            <span className="font-medium">
              {option.name}
            </span>
            <span className="text-xs text-gray-500">
              {option.strength} • {option.form}
            </span>
          </div>
        </li>
      )}
    />
  );
}
