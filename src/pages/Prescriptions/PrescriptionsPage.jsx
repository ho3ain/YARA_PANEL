import { useCallback, useEffect, useState } from "react";
import { Alert, Button, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import { useNavigate } from "react-router-dom";

import PrescriptionFilters from "../../components/prescriptions/PrescriptionFilters";
import PrescriptionTable from "../../components/prescriptions/PrescriptionTable";
import { searchPharmacistPrescriptions } from "../../api/prescriptionApi";

/**
 * Real data layer only. The response contract is an ARRAY of prescriptions
 * (OpenAPI: GET /pharmacist/prescriptions/search), so the page derives
 * "has next page" from the batch size — no invented totals.
 *
 * Approval / rejection are NOT prescription actions on this workspace's
 * contract (those live on the refill queue), so none are offered here.
 */
export default function PrescriptionsPage() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [prescriptions, setPrescriptions] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const res = await searchPharmacistPrescriptions({
        search: search || undefined,
        status: status || undefined,
        page: page + 1, // backend pagination contract is 1-based page/limit
        limit: rowsPerPage,
      });

      setPrescriptions(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(err);
      setPrescriptions([]);
    } finally {
      setLoading(false);
    }
  }, [search, status, page, rowsPerPage]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const hasNextPage = prescriptions.length === rowsPerPage;

  const handleView = (row) => {
    navigate(`/prescriptions/${row.prescription_id ?? row.id}`);
  };

  return (
    <>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div>
          <Typography variant="h5" className="font-bold text-gray-800">
            نسخه‌ها
          </Typography>

          <Typography variant="body2" className="text-gray-500 mt-1">
            مدیریت و بررسی نسخه‌های ثبت‌شده
          </Typography>
        </div>

        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => navigate("/prescriptions/create")}
          sx={{
            borderRadius: "12px",
            textTransform: "none",
            fontWeight: 600,
            px: 2.5,
            py: 1.2,
          }}
        >
          ثبت نسخه
        </Button>
      </div>

      <PrescriptionFilters
        search={search}
        status={status}
        onSearchChange={(value) => {
          setSearch(value);
          setPage(0);
        }}
        onStatusChange={(value) => {
          setStatus(value);
          setPage(0);
        }}
      />

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          action={
            <Button color="inherit" size="small" onClick={loadData}>
              تلاش مجدد
            </Button>
          }
        >
          دریافت نسخه‌ها ناموفق بود؛ لطفاً دوباره تلاش کنید.
        </Alert>
      )}

      <PrescriptionTable
        rows={prescriptions}
        loading={loading}
        page={page}
        rowsPerPage={rowsPerPage}
        hasNextPage={hasNextPage}
        onPageChange={(event, newPage) => setPage(newPage)}
        onRowsPerPageChange={(event) => {
          setRowsPerPage(parseInt(event.target.value, 10));
          setPage(0);
        }}
        onView={handleView}
      />

    </>
  );
}
