import React, { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  Grid,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Switch,
  TextField,
  Typography,
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import AddIcon from "@mui/icons-material/Add";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import PhoneIphoneIcon from "@mui/icons-material/PhoneIphone";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import communityApi from "../../api/communityApi";
import { normalizeApiError } from "../../utils/connectionErrors";

export default function CommunityExploreShelvesPage() {
  const queryClient = useQueryClient();
  const [selectedShelf, setSelectedShelf] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isAddItemModalOpen, setIsAddItemModalOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  // Form State for Shelf
  const [shelfForm, setShelfForm] = useState({
    code: "",
    title: "",
    subtitle: "",
    shelf_type: "TOPIC_CAROUSEL",
    title_en: "",
    subtitle_en: "",
    is_active: true,
    limit: 6,
  });

  // Form State for Shelf Item
  const [itemForm, setItemForm] = useState({
    item_type: "COLLECTION",
    custom_title: "",
    custom_subtitle: "",
    custom_media_url: "",
    custom_cta_label: "مشاهده جزییات",
    custom_cta_url: "",
  });

  const {
    data: shelvesData,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["community", "explore-shelves"],
    queryFn: async () => {
      const res = await communityApi.listShelvesAdmin();
      return res?.data || res || [];
    },
  });

  const createMutation = useMutation({
    mutationFn: (data) => communityApi.createShelfAdmin(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["community", "explore-shelves"] });
      setIsEditModalOpen(false);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => communityApi.updateShelfAdmin(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["community", "explore-shelves"] });
      setIsEditModalOpen(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => communityApi.deleteShelfAdmin(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["community", "explore-shelves"] });
    },
  });

  const reorderMutation = useMutation({
    mutationFn: (ids) => communityApi.reorderShelvesAdmin(ids),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["community", "explore-shelves"] });
    },
  });

  const addItemMutation = useMutation({
    mutationFn: ({ shelfId, data }) => communityApi.addShelfItemAdmin(shelfId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["community", "explore-shelves"] });
      setIsAddItemModalOpen(false);
    },
  });

  const removeItemMutation = useMutation({
    mutationFn: ({ shelfId, itemId }) => communityApi.removeShelfItemAdmin(shelfId, itemId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["community", "explore-shelves"] });
    },
  });

  const handleOpenCreate = () => {
    setSelectedShelf(null);
    setShelfForm({
      code: "",
      title: "",
      subtitle: "",
      shelf_type: "TOPIC_CAROUSEL",
      title_en: "",
      subtitle_en: "",
      is_active: true,
      limit: 6,
    });
    setIsEditModalOpen(true);
  };

  const handleOpenEdit = (shelf) => {
    setSelectedShelf(shelf);
    setShelfForm({
      code: shelf.code || "",
      title: shelf.title || "",
      subtitle: shelf.subtitle || "",
      shelf_type: shelf.shelf_type || "TOPIC_CAROUSEL",
      title_en: shelf.translations?.en?.title || "",
      subtitle_en: shelf.translations?.en?.subtitle || "",
      is_active: shelf.is_active ?? true,
      limit: shelf.query_config?.limit || 6,
    });
    setIsEditModalOpen(true);
  };

  const handleSaveShelf = () => {
    const payload = {
      code: shelfForm.code,
      title: shelfForm.title,
      subtitle: shelfForm.subtitle,
      shelf_type: shelfForm.shelf_type,
      is_active: shelfForm.is_active,
      translations: {
        en: {
          title: shelfForm.title_en,
          subtitle: shelfForm.subtitle_en,
        },
      },
      query_config: {
        limit: parseInt(shelfForm.limit, 10) || 6,
      },
    };

    if (selectedShelf) {
      updateMutation.mutate({ id: selectedShelf.shelf_id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const handleMoveShelf = (index, direction) => {
    if (!shelvesData) return;
    const items = [...shelvesData];
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= items.length) return;

    const temp = items[index];
    items[index] = items[targetIdx];
    items[targetIdx] = temp;

    const ids = items.map((s) => s.shelf_id);
    reorderMutation.mutate(ids);
  };

  const handleSaveItem = () => {
    if (!selectedShelf) return;
    addItemMutation.mutate({
      shelfId: selectedShelf.shelf_id,
      data: itemForm,
    });
  };

  const getShelfTypeChip = (type) => {
    switch (type) {
      case "TOPIC_CAROUSEL":
        return <Chip label="کاروسل موضوعات" color="primary" size="small" />;
      case "SCIENTIFIC_REVIEWED_FEED":
        return <Chip label="فید مقالات داوری‌شده" color="success" size="small" />;
      case "CURATED_COLLECTION":
        return <Chip label="مجموعه پرونده‌های منتخب" color="secondary" size="small" />;
      case "DOCTOR_SPOTLIGHT":
        return <Chip label="پزشکان و متخصصان برتر" color="info" size="small" />;
      case "BANNER_PROMO":
        return <Chip label="بنر و آگهی ویژه" color="warning" size="small" />;
      default:
        return <Chip label={type} size="small" />;
    }
  };

  return (
    <Box sx={{ p: 3, maxWidth: 1400, mx: "auto" }}>
      {/* ── Page Header ── */}
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        sx={{ mb: 3 }}
      >
        <Box>
          <Typography variant="h5" fontWeight="bold">
            مدیریت شلف‌ها و ساختار صفحه اکسپلور (Explore Shelves)
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            شخصی‌سازی چینش، بخش‌های موضوعی و پرونده‌های ویژه صفحه اکسپلور بدون نیاز به انتشار نسخه جدید اپلیکیشن
          </Typography>
        </Box>

        <Stack direction="row" spacing={1.5}>
          <Button
            variant="outlined"
            startIcon={<PhoneIphoneIcon />}
            onClick={() => setIsPreviewOpen(true)}
          >
            پیش‌نمایش چیدمان
          </Button>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleOpenCreate}
          >
            افزودن شلف جدید
          </Button>
        </Stack>
      </Stack>

      {error ? (
        <Alert severity="error" sx={{ mb: 3 }}>
          {normalizeApiError(error)}
        </Alert>
      ) : null}

      {/* ── Shelves List ── */}
      {isLoading ? (
        <Typography>در حال بارگذاری شلف‌های اکسپلور...</Typography>
      ) : (
        <Stack spacing={2.5}>
          {shelvesData && shelvesData.length > 0 ? (
            shelvesData.map((shelf, idx) => (
              <Card key={shelf.shelf_id} variant="outlined" sx={{ borderRadius: 2 }}>
                <CardHeader
                  title={
                    <Stack direction="row" alignItems="center" spacing={1.5}>
                      <Typography variant="subtitle1" fontWeight="bold">
                        {idx + 1}. {shelf.title}
                      </Typography>
                      {getShelfTypeChip(shelf.shelf_type)}
                      {!shelf.is_active && (
                        <Chip label="غیرفعال" size="small" color="default" />
                      )}
                    </Stack>
                  }
                  subheader={shelf.subtitle || `شناسه: ${shelf.code}`}
                  action={
                    <Stack direction="row" alignItems="center" spacing={0.5}>
                      <IconButton
                        size="small"
                        disabled={idx === 0}
                        onClick={() => handleMoveShelf(idx, -1)}
                        title="انتقال به بالا"
                      >
                        <ArrowUpwardIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        disabled={idx === shelvesData.length - 1}
                        onClick={() => handleMoveShelf(idx, 1)}
                        title="انتقال به پایین"
                      >
                        <ArrowDownwardIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        color="primary"
                        onClick={() => handleOpenEdit(shelf)}
                        title="ویرایش شلف"
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => {
                          if (window.confirm("آیا از حذف این شلف اطمینان دارید؟")) {
                            deleteMutation.mutate(shelf.shelf_id);
                          }
                        }}
                        title="حذف شلف"
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Stack>
                  }
                />
                <Divider />

                <CardContent sx={{ py: 1.5 }}>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    sx={{ mb: 1.5 }}
                  >
                    <Typography variant="body2" fontWeight="bold" color="text.secondary">
                      آیتم‌های اختصاصی این شلف ({shelf.items?.length || 0} مورد):
                    </Typography>
                    <Button
                      size="small"
                      startIcon={<AddIcon />}
                      onClick={() => {
                        setSelectedShelf(shelf);
                        setItemForm({
                          item_type: "COLLECTION",
                          custom_title: "",
                          custom_subtitle: "",
                          custom_media_url: "",
                          custom_cta_label: "مشاهده جزییات",
                          custom_cta_url: "",
                        });
                        setIsAddItemModalOpen(true);
                      }}
                    >
                      افزودن آیتم/کارت
                    </Button>
                  </Stack>

                  {shelf.items && shelf.items.length > 0 ? (
                    <Grid container spacing={1.5}>
                      {shelf.items.map((it) => (
                        <Grid item xs={12} sm={6} md={4} key={it.item_id}>
                          <Paper
                            variant="outlined"
                            sx={{ p: 1.5, position: "relative", bgcolor: "background.default" }}
                          >
                            <Typography variant="body2" fontWeight="bold" noWrap>
                              {it.custom_title || it.item_reference_id || "آیتم بدون عنوان"}
                            </Typography>
                            {it.custom_subtitle && (
                              <Typography variant="caption" color="text.secondary" noWrap display="block">
                                {it.custom_subtitle}
                              </Typography>
                            )}
                            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 1 }}>
                              <Chip label={it.item_type} size="small" variant="outlined" />
                              <IconButton
                                size="small"
                                color="error"
                                onClick={() =>
                                  removeItemMutation.mutate({
                                    shelfId: shelf.shelf_id,
                                    itemId: it.item_id,
                                  })
                                }
                              >
                                <DeleteIcon fontSize="small" />
                              </IconButton>
                            </Stack>
                          </Paper>
                        </Grid>
                      ))}
                    </Grid>
                  ) : (
                    <Typography variant="caption" color="text.secondary">
                      این شلف به‌صورت پویا از کوئری فید ({shelf.query_config?.limit || 5} آیتم) تغذیه می‌کند.
                    </Typography>
                  )}
                </CardContent>
              </Card>
            ))
          ) : (
            <Paper sx={{ p: 4, textAlign: "center" }}>
              <Typography color="text.secondary">
                هیچ شلفی تعریف نشده است. با دکمه بالا اولین شلف صفحه اکسپلور را بسازید.
              </Typography>
            </Paper>
          )}
        </Stack>
      )}

      {/* ── Create / Edit Shelf Modal ── */}
      <Dialog
        open={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          {selectedShelf ? `ویرایش شلف: ${selectedShelf.title}` : "ایجاد شلف جدید در اکسپلور"}
        </DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="شناسه یکتا (کد سیستمی)"
                value={shelfForm.code}
                onChange={(e) => setShelfForm((p) => ({ ...p, code: e.target.value }))}
                disabled={Boolean(selectedShelf)}
                placeholder="e.g. featured_topics_carousel"
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>نوع نمایش شلف</InputLabel>
                <Select
                  value={shelfForm.shelf_type}
                  label="نوع نمایش شلف"
                  onChange={(e) => setShelfForm((p) => ({ ...p, shelf_type: e.target.value }))}
                >
                  <MenuItem value="TOPIC_CAROUSEL">کاروسل افقی موضوعات سلامت</MenuItem>
                  <MenuItem value="SCIENTIFIC_REVIEWED_FEED">فید مقالات تاییدشده داوری علمی</MenuItem>
                  <MenuItem value="CURATED_COLLECTION">مجموعه پرونده‌ها و راهنماهای ویژه</MenuItem>
                  <MenuItem value="DOCTOR_SPOTLIGHT">کارت‌های معرفی پزشکان و متخصصان</MenuItem>
                  <MenuItem value="BANNER_PROMO">بنر اعلان و طرح‌های ویژه سلامت</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="عنوان شلف (فارسی)"
                value={shelfForm.title}
                onChange={(e) => setShelfForm((p) => ({ ...p, title: e.target.value }))}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="عنوان انگلیسی (En Translation)"
                value={shelfForm.title_en}
                onChange={(e) => setShelfForm((p) => ({ ...p, title_en: e.target.value }))}
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                label="توضیحات / زیرعنوان (فارسی)"
                value={shelfForm.subtitle}
                onChange={(e) => setShelfForm((p) => ({ ...p, subtitle: e.target.value }))}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                type="number"
                label="سقف تعداد آیتم‌ها (Limit)"
                value={shelfForm.limit}
                onChange={(e) => setShelfForm((p) => ({ ...p, limit: e.target.value }))}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <Stack direction="row" alignItems="center" spacing={1} sx={{ mt: 1 }}>
                <Typography variant="body2">وضعیت فعال در اپلیکیشن:</Typography>
                <Switch
                  checked={shelfForm.is_active}
                  onChange={(e) => setShelfForm((p) => ({ ...p, is_active: e.target.checked }))}
                />
              </Stack>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setIsEditModalOpen(false)}>انصراف</Button>
          <Button
            variant="contained"
            onClick={handleSaveShelf}
            disabled={createMutation.isPending || updateMutation.isPending}
          >
            ذخیره تغییرات
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Add Custom Shelf Item Modal ── */}
      <Dialog
        open={isAddItemModalOpen}
        onClose={() => setIsAddItemModalOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>افزودن کارت اختصاصی به شلف</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <FormControl fullWidth>
              <InputLabel>نوع آیتم</InputLabel>
              <Select
                value={itemForm.item_type}
                label="نوع آیتم"
                onChange={(e) => setItemForm((p) => ({ ...p, item_type: e.target.value }))}
              >
                <MenuItem value="COLLECTION">پرونده / مجموعه سلامت</MenuItem>
                <MenuItem value="POST">پست یا مقاله شاخص</MenuItem>
                <MenuItem value="TOPIC">موضوع یا تخصص خاص</MenuItem>
                <MenuItem value="DOCTOR">پزشک / متخصص برجسته</MenuItem>
                <MenuItem value="CUSTOM_BANNER">بنر سفارشی با اکشن</MenuItem>
              </Select>
            </FormControl>

            <TextField
              fullWidth
              label="عنوان کارت"
              value={itemForm.custom_title}
              onChange={(e) => setItemForm((p) => ({ ...p, custom_title: e.target.value }))}
            />

            <TextField
              fullWidth
              label="توضیحات کوتاه"
              value={itemForm.custom_subtitle}
              onChange={(e) => setItemForm((p) => ({ ...p, custom_subtitle: e.target.value }))}
            />

            <TextField
              fullWidth
              label="آدرس تصویر بنر / رسانه (Media URL)"
              value={itemForm.custom_media_url}
              onChange={(e) => setItemForm((p) => ({ ...p, custom_media_url: e.target.value }))}
            />

            <TextField
              fullWidth
              label="متن دکمه اقدام (CTA Label)"
              value={itemForm.custom_cta_label}
              onChange={(e) => setItemForm((p) => ({ ...p, custom_cta_label: e.target.value }))}
            />

            <TextField
              fullWidth
              label="لینک مقصد / Deep Link"
              value={itemForm.custom_cta_url}
              onChange={(e) => setItemForm((p) => ({ ...p, custom_cta_url: e.target.value }))}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setIsAddItemModalOpen(false)}>انصراف</Button>
          <Button
            variant="contained"
            onClick={handleSaveItem}
            disabled={addItemMutation.isPending}
          >
            افزودن کارت
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Mobile Layout Simulation Preview Modal ── */}
      <Dialog
        open={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ textAlign: "center" }}>
          <Stack direction="row" alignItems="center" justifyContent="center" spacing={1}>
            <PhoneIphoneIcon color="primary" />
            <Typography variant="h6" fontWeight="bold">
              شبیه‌ساز چیدمان اکسپلور موبایل
            </Typography>
          </Stack>
        </DialogTitle>
        <DialogContent dividers sx={{ bgcolor: "#F8FAFC", p: 2 }}>
          <Stack spacing={2.5}>
            {shelvesData &&
              shelvesData
                .filter((s) => s.is_active)
                .map((shelf) => (
                  <Paper
                    key={shelf.shelf_id}
                    elevation={1}
                    sx={{ p: 2, borderRadius: 2, borderTop: "3px solid #0284C7" }}
                  >
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Typography variant="subtitle2" fontWeight="bold">
                        {shelf.title}
                      </Typography>
                      {getShelfTypeChip(shelf.shelf_type)}
                    </Stack>
                    <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                      {shelf.subtitle}
                    </Typography>

                    <Box
                      sx={{
                        mt: 1.5,
                        p: 1.5,
                        bgcolor: "#F1F5F9",
                        borderRadius: 1,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        minHeight: 50,
                      }}
                    >
                      <Typography variant="caption" color="text.secondary">
                        {shelf.items?.length
                          ? `${shelf.items.length} آیتم انتخابی`
                          : `فید خودکار (${shelf.query_config?.limit || 5} آیتم)`}
                      </Typography>
                    </Box>
                  </Paper>
                ))}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setIsPreviewOpen(false)}>بستن پیش‌نمایش</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
