import { useEffect, useMemo, useState } from "react";
import { Button, Typography, Snackbar, Alert } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import { useNavigate } from "react-router-dom";
import PrescriptionFilters from "../../components/prescriptions/PrescriptionFilters";
import PrescriptionTable from "../../components/prescriptions/PrescriptionTable";

const mockData = [
  { id: 1001, patientName: "Ali Ahmadi", createdAt: "2026-05-01", status: "PENDING", totalItems: 3 },
  { id: 1002, patientName: "Sara Mohammadi", createdAt: "2026-05-02", status: "APPROVED", totalItems: 2 },
  { id: 1003, patientName: "Reza Karimi", createdAt: "2026-05-03", status: "REJECTED", totalItems: 1 },
  { id: 1004, patientName: "Niloofar Hosseini", createdAt: "2026-05-04", status: "CONFIRMED", totalItems: 4 },
  { id: 1005, patientName: "Mahdi Ebrahimi", createdAt: "2026-05-04", status: "PENDING", totalItems: 2 },
  { id: 1006, patientName: "Fatemeh Jafari", createdAt: "2026-05-05", status: "APPROVED", totalItems: 5 },
];

export default function PrescriptionsPage() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [prescriptions, setPrescriptions] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);

  const [toast, setToast] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  const showToast = (message, severity = "success") => {
    setToast({ open: true, message, severity });
  };

  const loadData = async () => {
    try {
      setLoading(true);

      setTimeout(() => {
        setPrescriptions(mockData);
        setLoading(false);
      }, 500);

      // API واقعی
      // const res = await prescriptionApi.listPrescriptions();
      // setPrescriptions(res.data || []);
    } catch (error) {
      console.error(error);
      showToast("Failed to load prescriptions", "error");
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredRows = useMemo(() => {
    return prescriptions.filter((item) => {
      const matchesSearch =
        item.patientName?.toLowerCase().includes(search.toLowerCase()) ||
        String(item.id).includes(search);

      const matchesStatus = status ? item.status === status : true;

      return matchesSearch && matchesStatus;
    });
  }, [prescriptions, search, status]);

  const paginatedRows = useMemo(() => {
    const start = page * rowsPerPage;
    return filteredRows.slice(start, start + rowsPerPage);
  }, [filteredRows, page, rowsPerPage]);

  const handleView = (row) => {
    navigate(`/prescriptions/${row.id}`);
  };

  const handleApprove = async (row) => {
    try {
      setPrescriptions((prev) =>
        prev.map((item) =>
          item.id === row.id ? { ...item, status: "APPROVED" } : item
        )
      );
      showToast(`Prescription #${row.id} approved`);
    } catch {
      showToast("Approve action failed", "error");
    }
  };

  const handleReject = async (row) => {
    try {
      setPrescriptions((prev) =>
        prev.map((item) =>
          item.id === row.id ? { ...item, status: "REJECTED" } : item
        )
      );
      showToast(`Prescription #${row.id} rejected`);
    } catch {
      showToast("Reject action failed", "error");
    }
  };

  const handleConfirm = async (row) => {
    try {
      setPrescriptions((prev) =>
        prev.map((item) =>
          item.id === row.id ? { ...item, status: "CONFIRMED" } : item
        )
      );
      showToast(`Prescription #${row.id} confirmed`);
    } catch {
      showToast("Confirm action failed", "error");
    }
  };

  return (
    <>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div>
          <Typography variant="h5" className="font-bold text-gray-800">
            Prescriptions
          </Typography>

          <Typography variant="body2" className="text-gray-500 mt-1">
            Manage, review and process prescription requests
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
          Create Prescription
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

      <PrescriptionTable
        rows={paginatedRows}
        loading={loading}
        page={page}
        rowsPerPage={rowsPerPage}
        total={filteredRows.length}
        onPageChange={(event, newPage) => setPage(newPage)}
        onRowsPerPageChange={(event) => {
          setRowsPerPage(parseInt(event.target.value, 10));
          setPage(0);
        }}
        onView={handleView}
        onApprove={handleApprove}
        onReject={handleReject}
        onConfirm={handleConfirm}
      />

      <Snackbar
        open={toast.open}
        autoHideDuration={2500}
        onClose={() => setToast((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          severity={toast.severity}
          variant="filled"
          onClose={() => setToast((prev) => ({ ...prev, open: false }))}
        >
          {toast.message}
        </Alert>
      </Snackbar>
    </>
  );
}
