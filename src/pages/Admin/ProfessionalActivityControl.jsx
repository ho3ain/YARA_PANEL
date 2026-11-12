import { useState } from "react";
import PropTypes from "prop-types";
import { useQuery } from "@tanstack/react-query";
import { Alert, Box, Button, Dialog, DialogContent, DialogTitle, LinearProgress, Stack, TextField, Typography } from "@mui/material";
import { usePermission } from "../../auth/access";
import { changeProfessionalActivity, getProfessionalActivity } from "../../api/providerAdministrationApi";
export default function ProfessionalActivityControl({ userId }) {
  const allowed = usePermission("provider.activity.manage");
  const query = useQuery({ queryKey: ["professional-activity", userId], queryFn: () => getProfessionalActivity(userId), enabled: allowed && !!userId, retry: false, staleTime: 0 });
  const [open, setOpen] = useState(false), [reason, setReason] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState(null), [done, setDone] = useState(false), [uncertain, setUncertain] = useState(false);
  const reload = async () => { const result = await query.refetch(); if (!result.error) { setUncertain(false); setError(null); } };
  const submit = async () => {
    setBusy(true); setError(null); setDone(false);
    try { await changeProfessionalActivity(userId, { expected_version: query.data.version, status: "suspended", reason: reason.trim() }); setOpen(false); setReason(""); await query.refetch(); setDone(true); }
    catch (e) { setError(e); setUncertain(true); } finally { setBusy(false); }
  };
  if (!allowed || !userId || query.error?.status === 404) return null;
  return <Box sx={{ my: 2 }}><Typography component="h2" variant="h6">فعالیت حرفه‌ای</Typography>
    {query.isFetching && <LinearProgress aria-label="دریافت وضعیت فعالیت"/>}
    {(error || query.isError) && <Alert severity="error">{(error ?? query.error)?.status === 409 ? "نسخه فعالیت تغییر کرده؛ وضعیت سرور را دریافت کنید. بازپخش خودکار انجام نمی‌شود." : "دریافت یا لغو فعالیت انجام نشد؛ مجوز فعلی و وضعیت سرور را بررسی کنید."}</Alert>}
    {done && <Alert severity="success">فعالیت حرفه‌ای لغو شد. حساب و سوابق حفظ شدند.</Alert>}
    {query.data && <Typography>وضعیت: {query.data.eligibility_status === "active" ? "فعال" : "غیرفعال حرفه‌ای"} — نسخه {query.data.version}</Typography>}
    <Button disabled={busy || query.isFetching} onClick={reload}>دریافت وضعیت فعالیت از سرور</Button>
    <Button color="error" variant="outlined" disabled={busy || uncertain || query.isFetching || query.data?.eligibility_status !== "active"} onClick={() => {setOpen(true);setDone(false);}}>لغو فعالیت حرفه‌ای</Button>
    <Dialog open={open} onClose={() => {if(!busy)setOpen(false);}} fullWidth><DialogTitle>تأیید لغو فعالیت حرفه‌ای</DialogTitle><DialogContent><Stack spacing={2} sx={{pt:1}}><Alert severity="warning">دسترسی حرفه‌ای، بالینی و ارائه خدمت قطع می‌شود. حساب، سوابق و امکان پیگیری پرونده حذف یا مسدود نمی‌شوند. این عملیات با مسدودکردن کل حساب متفاوت است.</Alert><TextField label="دلیل لغو فعالیت" multiline value={reason} onChange={e=>setReason(e.target.value)} disabled={busy || uncertain} inputProps={{minLength:3,maxLength:1000}}/><Button color="error" variant="contained" disabled={busy || uncertain || reason.trim().length<3} onClick={submit}>تأیید و قطع فعالیت حرفه‌ای</Button><Button disabled={busy} onClick={()=>setOpen(false)}>انصراف</Button></Stack></DialogContent></Dialog>
  </Box>;
}
ProfessionalActivityControl.propTypes = { userId: PropTypes.string };
