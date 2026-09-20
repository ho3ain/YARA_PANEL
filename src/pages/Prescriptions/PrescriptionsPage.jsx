import { useState } from "react";
import { Alert, Button, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import { useNavigate } from "react-router-dom";

import PrescriptionFilters from "../../components/prescriptions/PrescriptionFilters";
import PrescriptionTable from "../../components/prescriptions/PrescriptionTable";
import { usePharmacistPrescriptions } from "../../api/hooks";

/**
 * Real data layer only (OPS-024 React Query). The response contract is an
 * ARRAY of prescriptions (OpenAPI: GET /pharmacist/prescriptions/search), so
 * the page derives "has next page" from the batch size — no invented totals.
 *
 * Approval / rejection are NOT prescription actions on this workspace's
 * contract (those live on the refill queue), so none are offered here.
 */
export default function PrescriptionsPage() {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const filters = {
    search: search || undefined,
    status: status || undefined,
    page: page + 1, // backend pagination contract is 1-based page/limit
    limit: rowsPerPage,
  };

  const { data: prescriptions, isPending, isError, refetch } =
    usePharmacistPrescriptions(filters);

  const loading = isPending;
  const prescriptionsList = Array.isArray(prescriptions) ? prescriptions : [];

  const hasNextPage = prescriptionsList.length === rowsPerPage;

  const handleView = (row) => {
    // Real router path (the bare /prescriptions/:id redirect could not
    // interpolate the param — Phase-2 navigates directly).
    navigate(`/pharmacy/prescriptions/${row.prescription_id ?? row.id}`);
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
          onClick={() => navigate("/pharmacy/prescriptions/create")}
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

      {isError && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          action={
            <Button color="inherit" size="small" onClick={() => refetch()}>
              تلاش مجدد
            </Button>
          }
        >
          دریافت نسخه‌ها ناموفق بود؛ لطفاً دوباره تلاش کنید.
        </Alert>
      )}

      <PrescriptionTable
        rows={prescriptionsList}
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
