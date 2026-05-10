import { useState } from "react";
import {
  Paper,
  Typography,
  TextField,
  Button,
  IconButton,
  Stack,
  Divider,
  Snackbar,
  Alert,
} from "@mui/material";

import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import { useNavigate } from "react-router-dom";

import * as prescriptionApi from "../../api/prescriptionApi";
import MedicationSelector from "../../components/medications/MedicationSelector";
import { checkDrugInteractions } from "../../api/medicationApi";
import DrugInteractionAlert from "../../components/medications/DrugInteractionAlert";

const emptyMedication = {
  medication: null,
  medicationId: "",
  medicationName: "",
  dosage: "",
  quantity: "",
  instruction: "",
};

export default function CreatePrescriptionPage() {
  const navigate = useNavigate();

  const [patientId, setPatientId] = useState("");
  const [medications, setMedications] = useState([emptyMedication]);
  const [loading, setLoading] = useState(false);

  const [interactions, setInteractions] = useState([]);

  const [toast, setToast] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  const showToast = (message, severity = "success") => {
    setToast({ open: true, message, severity });
  };

  const handleMedicationChange = (index, field, value) => {
    const updated = [...medications];
    updated[index][field] = value;
    setMedications(updated);
  };

  const addMedicationRow = () => {
    setMedications([...medications, { ...emptyMedication }]);
  };

  const removeMedicationRow = (index) => {
    const updated = medications.filter((_, i) => i !== index);
    setMedications(updated);
  };

  const handleMedicationSelect = async (medication, index) => {
    if (!medication) return;

    handleMedicationChange(index, "medication", medication);
    handleMedicationChange(index, "medicationId", medication.id);
    handleMedicationChange(index, "medicationName", medication.name);

    try {
      const res = await checkDrugInteractions(medication.id);
      setInteractions(res.data || []);
    } catch (err) {
      console.error("interaction check failed", err);
    }
  };

  const validateForm = () => {
    if (!patientId) {
      showToast("Patient is required", "error");
      return false;
    }

    for (let med of medications) {
      if (!med.medicationId || !med.dosage || !med.quantity) {
        showToast("All medication fields must be filled", "error");
        return false;
      }
    }

    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    try {
      setLoading(true);

      const payload = {
        patientId,
        items: medications.map((m) => ({
          medicationId: m.medicationId,
          dosage: m.dosage,
          quantity: m.quantity,
          instruction: m.instruction,
        })),
      };

      await prescriptionApi.createPrescription(payload);

      showToast("Prescription created successfully");

      setTimeout(() => {
        navigate("/prescriptions");
      }, 1200);
    } catch (error) {
      console.error(error);
      showToast("Failed to create prescription", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <Paper className="p-6 rounded-2xl shadow-sm border border-gray-100 max-w-5xl mx-auto">
        <Typography variant="h5" className="font-bold mb-6">
          Create Prescription
        </Typography>

        <TextField
          label="Patient ID"
          value={patientId}
          onChange={(e) => setPatientId(e.target.value)}
          fullWidth
          className="mb-6"
        />

        <Divider className="mb-6" />

        <Typography variant="h6" className="mb-4">
          Medications
        </Typography>

        <DrugInteractionAlert interactions={interactions} />

        {medications.map((med, index) => (
          <Paper
            key={index}
            className="p-4 mb-4 border border-gray-100 rounded-xl"
          >
            <Stack spacing={2} direction={{ xs: "column", md: "row" }}>
              <MedicationSelector
                value={med.medication}
                onChange={(medication) =>
                  handleMedicationSelect(medication, index)
                }
              />

              <TextField
                label="Dosage"
                value={med.dosage}
                onChange={(e) =>
                  handleMedicationChange(index, "dosage", e.target.value)
                }
                fullWidth
              />

              <TextField
                label="Quantity"
                type="number"
                value={med.quantity}
                onChange={(e) =>
                  handleMedicationChange(index, "quantity", e.target.value)
                }
                fullWidth
              />

              <TextField
                label="Instruction"
                value={med.instruction}
                onChange={(e) =>
                  handleMedicationChange(index, "instruction", e.target.value)
                }
                fullWidth
              />

              <IconButton
                color="error"
                onClick={() => removeMedicationRow(index)}
              >
                <DeleteIcon />
              </IconButton>
            </Stack>
          </Paper>
        ))}

        <Button
          startIcon={<AddIcon />}
          onClick={addMedicationRow}
          variant="outlined"
          className="mb-6"
        >
          Add Medication
        </Button>

        <Divider className="mb-6" />

        <Stack direction="row" spacing={2}>
          <Button
            variant="contained"
            onClick={handleSubmit}
            disabled={loading}
            sx={{
              borderRadius: "12px",
              textTransform: "none",
              fontWeight: 600,
            }}
          >
            Create Prescription
          </Button>

          <Button
            variant="outlined"
            onClick={() => navigate("/prescriptions")}
          >
            Cancel
          </Button>
        </Stack>
      </Paper>

      <Snackbar
        open={toast.open}
        autoHideDuration={2500}
        onClose={() => setToast({ ...toast, open: false })}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert severity={toast.severity} variant="filled">
          {toast.message}
        </Alert>
      </Snackbar>
    </div>
  );
}
