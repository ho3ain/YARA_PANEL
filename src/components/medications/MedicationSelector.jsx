import { useEffect, useRef, useState } from "react";
import { Autocomplete, CircularProgress, TextField } from "@mui/material";

import { listMedications } from "../../api/medicationApi";

/**
 * Catalog medication picker (GET /medication/catalog — the real search
 * parameter is `q`; the previous version sent `search`, which the backend
 * validation whitelist silently dropped, so "search" returned the same
 * unfiltered first page for every query — a fake capability).
 *
 * Emits the full catalog row; identity is `medication_id` (the previous
 * version read `medication.id`, which does not exist on the entity).
 */
export default function MedicationSelector({
  value,
  onChange,
  error,
  disabled = false,
  label = "دارو",
}) {
  const [options, setOptions] = useState([]);
  const [inputValue, setInputValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  const cache = useRef({});
  const debounceRef = useRef(null);
  const requestSeq = useRef(0);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    const query = inputValue.trim();
    if (query.length < 2) {
      setOptions([]);
      setLoading(false);
      return undefined;
    }

    debounceRef.current = setTimeout(async () => {
      if (cache.current[query]) {
        setOptions(cache.current[query]);
        setFailed(false);
        return;
      }
      const seq = ++requestSeq.current;
      try {
        setLoading(true);
        const res = await listMedications({ q: query, limit: 10 });
        if (seq !== requestSeq.current) return; // a newer query superseded this one
        const items = Array.isArray(res?.data?.items) ? res.data.items : [];
        cache.current[query] = items;
        setOptions(items);
        setFailed(false);
      } catch (err) {
        if (seq !== requestSeq.current) return;
        setOptions([]);
        setFailed(true);
      } finally {
        if (seq === requestSeq.current) setLoading(false);
      }
    }, 400);

    return () => clearTimeout(debounceRef.current);
  }, [inputValue]);

  const describe = (option) =>
    [option?.name, option?.strength, option?.dosage_form]
      .filter(Boolean)
      .join(" — ");

  return (
    <Autocomplete
      fullWidth
      disabled={disabled}
      options={options}
      loading={loading}
      noOptionsText={
        failed
          ? "جست‌وجوی دارو ناموفق بود؛ دوباره تلاش کنید"
          : inputValue.trim().length < 2
            ? "حداقل ۲ حرف بنویسید"
            : "دارویی با این نام یافت نشد"
      }
      getOptionLabel={(option) => describe(option)}
      isOptionEqualToValue={(option, v) =>
        Boolean(v) && option?.medication_id === v?.medication_id
      }
      filterOptions={(x) => x}
      value={value ?? null}
      onChange={(event, newValue) => onChange(newValue)}
      onInputChange={(event, newInputValue) => setInputValue(newInputValue)}
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          placeholder="جست‌وجوی دارو…"
          error={Boolean(error)}
          helperText={error}
          InputProps={{
            ...params.InputProps,
            endAdornment: (
              <>
                {loading ? <CircularProgress color="inherit" size={20} /> : null}
                {params.InputProps.endAdornment}
              </>
            ),
          }}
        />
      )}
    />
  );
}
