import { useState } from "react";
import { useNavigate } from "react-router";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Pagination from "@mui/material/Pagination";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";

import CircularProgress from "@mui/material/CircularProgress";
import Alert from "@mui/material/Alert";

import { useDoctorPatients } from "../../api/hooks";

const faDate = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium" }).format(date);
};

const PAGE_SIZE = 20;

/**
 * OPS-081 — /doctor/patients — «My Patients».
 *
 * The list IS the server's relationship-scoped result: only patients with a
 * CURRENT active doctor connection to the signed-in doctor, decided
 * server-side. There is NO client filter/search over a partial page (fake
 * filtering) and NO invented columns — name, connection date and the
 * recorded permissions are the whole L0 projection.
 *
 * Pagination is server-side ({total, page, limit}); only the current page
 * is ever requested.
 */
export default function DoctorPatientsPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const { data, isPending, isError } = useDoctorPatients({
    page,
    limit: PAGE_SIZE,
  });

  if (isPending) {
    return (
      <Box sx={{ display: "grid", placeItems: "center", py: 10 }}>
        <CircularProgress aria-label="در حال دریافت فهرست بیماران" />
      </Box>
    );
  }

  if (isError) {
    return (
      <Box sx={{ p: { xs: 2, md: 3 } }}>
        <Alert severity="error">
          <Typography variant="subtitle1" fontWeight={700}>
            خطا در دریافت فهرست بیماران
          </Typography>
          <Typography variant="body2">دوباره تلاش کنید.</Typography>
        </Alert>
        <Button variant="contained" sx={{ mt: 2 }} onClick={() => setPage(1)}>
          تلاش دوباره
        </Button>
      </Box>
    );
  }

  const patients = Array.isArray(data?.patients) ? data.patients : [];
  const total = Number(data?.total ?? 0);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{ mb: 2 }}
      >
        <Typography variant="h5" fontWeight={700}>
          بیماران من
        </Typography>
        <Typography variant="body2" color="text.secondary">
          مجموع: {total.toLocaleString("fa-IR")} بیمار
        </Typography>
      </Stack>

      {patients.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: "center" }}>
          <Typography variant="h6" gutterBottom>
            هنوز بیماری به شما متصل نشده است
          </Typography>
          <Typography variant="body2" color="text.secondary">
            بیماران فقط از طریق درخواست ارتباط تأییدشده در سامانه به فهرست شما
            اضافه می‌شوند.
          </Typography>
        </Paper>
      ) : (
        <>
          <TableContainer component={Paper}>
            <Table size="small" aria-label="فهرست بیماران">
              <TableHead>
                <TableRow>
                  <TableCell>نام بیمار</TableCell>
                  <TableCell>شروع ارتباط</TableCell>
                  <TableCell>دسترسی‌ها</TableCell>
                  <TableCell align="left"> </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {patients.map((patient) => (
                  <TableRow
                    key={patient.patient_id}
                    hover
                    onClick={() => navigate(`/doctor/patients/${patient.patient_id}`)}
                    sx={{ cursor: "pointer" }}
                  >
                    <TableCell>
                      {[patient.first_name, patient.last_name]
                        .filter(Boolean)
                        .join(" ") || "بدون نام ثبت‌شده"}
                    </TableCell>
                    <TableCell>{faDate(patient.connected_at) ?? "—"}</TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={0.5} sx={{ flexWrap: "wrap" }}>
                        {(patient.permissions ?? []).slice(0, 2).map((permission) => (
                          <Chip
                            key={permission}
                            label={permission}
                            size="small"
                            variant="outlined"
                          />
                        ))}
                        {(patient.permissions ?? []).length > 2 ? (
                          <Chip
                            size="small"
                            label={`+${patient.permissions.length - 2}`}
                          />
                        ) : null}
                      </Stack>
                    </TableCell>
                    <TableCell align="left">
                      <Button size="small">مشاهده پرونده</Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          {pageCount > 1 ? (
            <Stack alignItems="center" sx={{ mt: 2 }}>
              <Pagination
                count={pageCount}
                page={page}
                onChange={(_, next) => setPage(next)}
                color="primary"
              />
            </Stack>
          ) : null}
        </>
      )}
    </Box>
  );
}
