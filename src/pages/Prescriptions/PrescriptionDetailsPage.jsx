import { useCallback, useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Typography,
  CircularProgress,
  Button,
  Stack,
} from "@mui/material";

import { getPatientPrescription } from "../../api/prescriptionApi";

import PrescriptionInfoCard from "../../components/prescriptions/PrescriptionInfoCard";
import PrescriptionMedicationsTable from "../../components/prescriptions/PrescriptionMedicationsTable";
import PrescriptionStatusTimeline from "../../components/prescriptions/PrescriptionStatusTimeline";
import PrescriptionActionButtons from "../../components/prescriptions/PrescriptionActionButtons";

export default function PrescriptionDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [prescription, setPrescription] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchPrescription = useCallback(async () => {
    try {
      setLoading(true);

      const res = await getPatientPrescription(id);

      setPrescription(res.data);
    } catch (err) {
      console.error("Failed to load prescription:", err);
      setPrescription(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) {
      fetchPrescription();
    }
  }, [id, fetchPrescription]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <CircularProgress />
      </div>
    );
  }

  if (!prescription) {
    return (
      <Typography variant="h6">
        Prescription not found
      </Typography>
    );
  }

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <Stack
        direction="row"
        justifyContent="space-between"
        className="mb-6"
      >
        <Typography variant="h5" fontWeight="bold">
          Prescription #{prescription.id}
        </Typography>

        <Button
          variant="outlined"
          onClick={() => navigate("/prescriptions")}
        >
          Back
        </Button>
      </Stack>

      <div className="grid grid-cols-12 gap-6">
        <div className="col-span-12 lg:col-span-8">
          <PrescriptionInfoCard prescription={prescription} />

          <div className="mt-6">
            <PrescriptionMedicationsTable
              medications={prescription.items || []}
            />
          </div>
        </div>

        <div className="col-span-12 lg:col-span-4">
          <PrescriptionActionButtons
            prescription={prescription}
            refresh={fetchPrescription}
          />

          <div className="mt-6">
            <PrescriptionStatusTimeline
              history={prescription.statusHistory || []}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
