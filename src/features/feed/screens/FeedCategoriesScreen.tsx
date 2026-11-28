import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { BaseModal } from '@core/components';
import { useAuth } from '@features/auth';
import { apiFetch, showAlert } from '@core';
import { colors, common, STATUS_BAR_PADDING } from '@core/theme';
import {
  Wheat,
  Plus,
  Pencil,
  Trash2,
  ArrowLeft,
  X,
  Layers,
  Sparkles,
  CheckCircle2,
  Info,
} from "lucide-react-native";
import { IFeedCategory } from '@types';

export const FeedCategoriesScreen: React.FC<any> = ({ navigation }) => {
  const { token, user, activeFarm } = useAuth();
  const [categories, setCategories] = useState<IFeedCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Add / Edit Modal
  const [modalVisible, setModalVisible] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [categoryDesc, setCategoryDesc] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const canManage = user?.role === "owner" || user?.role === "manager";
  const isLayer = activeFarm?.animalType === "layer";

  // Recommended standard presets based on animal type
  const presetSuggestions = isLayer
    ? ["Layer Starter", "Layer Grower", "Layer Phase 1", "Layer Phase 2"]
    : ["Broiler Pre-Starter", "Broiler Starter", "Broiler Grower", "Broiler Finisher"];

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const data = await apiFetch("/feed-categories", {}, token, activeFarm?._id);
      setCategories(data || []);
    } catch (e: any) {
      showAlert("Error", e?.message || "Failed to load feed categories");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token, activeFarm?._id]);

  useEffect(() => {
    load();
  }, [load]);

  const openAddModal = (initialName = "") => {
    setIsEditing(false);
    setEditingId("");
    setCategoryName(initialName);
    setCategoryDesc("");
    setModalVisible(true);
  };

  const openEditModal = (cat: IFeedCategory) => {
    setIsEditing(true);
    setEditingId(cat._id);
    setCategoryName(cat.name);
    setCategoryDesc(cat.description || "");
    setModalVisible(true);
  };

  const handleSaveCategory = async () => {
    if (!categoryName.trim()) {
      showAlert("Validation Error", "Category name cannot be empty.");
      return;
    }

    setSubmitting(true);
    try {
      if (isEditing) {
        await apiFetch(
          `/feed-categories/${editingId}`,
          {
            method: "PATCH",
            body: JSON.stringify({
              name: categoryName.trim(),
              description: categoryDesc.trim() || undefined,
            }),
          },
          token,
          activeFarm?._id,
        );
        showAlert("Success", "Feed category updated successfully.");
      } else {
        await apiFetch(
          "/feed-categories",
          {
            method: "POST",
            body: JSON.stringify({
              name: categoryName.trim(),
              description: categoryDesc.trim() || undefined,
            }),
          },
          token,
          activeFarm?._id,
        );
        showAlert("Success", `Feed category "${categoryName.trim()}" created.`);
      }

      setModalVisible(false);
      setCategoryName("");
      setCategoryDesc("");
      load();
    } catch (err: any) {
      showAlert("Error", err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteCategory = (cat: IFeedCategory) => {
    showAlert(
      "Confirm Action",
      `Are you sure you want to delete or deactivate "${cat.name}"? If used in historical expenses or stock, it will be safely deactivated to preserve financial records.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              const res = await apiFetch(
                `/feed-categories/${cat._id}`,
                { method: "DELETE" },
                token,
                activeFarm?._id,
              );
              showAlert("Success", res.message || "Feed category removed.");
              load();
            } catch (err: any) {
              showAlert("Error", err.message);
            }
          },
        },
      ],
    );
  };

  if (loading) {
    return (
      <View style={[common.screen, { justifyContent: "center", alignItems: "center" }]}>
        <ActivityIndicator size="large" color={colors.amber} />
      </View>
    );
  }

  return (
    <View style={common.screen}>
      {/* Header */}
      <View style={s.topHeader}>
        <TouchableOpacity style={s.backBtn} onPress={() => navigation.goBack()}>
          <ArrowLeft size={16} color={colors.amber} />
        </TouchableOpacity>
        <View style={{ marginLeft: 12, flex: 1 }}>
          <Text style={s.headerTitle}>Feed Types & Formulas</Text>
          <Text style={s.headerSub}>
            {categories.length} custom feed categories configured
          </Text>
        </View>
        {canManage && (
          <TouchableOpacity style={s.addBtn} onPress={() => openAddModal()}>
            <Plus size={14} color="#fff" style={{ marginRight: 4 }} />
            <Text style={s.addBtnText}>New Type</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        contentContainerStyle={common.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
            colors={[colors.amber]}
          />
        }
      >
        {/* Info Banner */}
        <View style={s.infoBanner}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 4 }}>
            <Wheat size={16} color={colors.amber} />
            <Text style={{ fontSize: 13, fontWeight: "800", color: colors.amber }}>
              Farm Feed Category Management
            </Text>
          </View>
          <Text style={{ fontSize: 12, color: colors.textMuted, lineHeight: 18 }}>
            These feed types are dynamically used when recording feed purchases and inventory under your farm ({activeFarm?.name}). Farm owners can customize names and formulas anytime.
          </Text>
        </View>

        {/* Quick Add Presets */}
        {canManage && (
          <View style={{ marginBottom: 16 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 8 }}>
              <Sparkles size={13} color={colors.brand} />
              <Text style={{ fontSize: 12, fontWeight: "800", color: colors.textMain }}>
                Quick Add Recommended Formulas:
              </Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {presetSuggestions.map((preset) => {
                const alreadyExists = categories.some(
                  (c) => c.name.toLowerCase() === preset.toLowerCase(),
                );
                return (
                  <TouchableOpacity
                    key={preset}
                    style={[
                      s.presetChip,
                      alreadyExists && { opacity: 0.5, borderColor: colors.border },
                    ]}
                    disabled={alreadyExists}
                    onPress={() => openAddModal(preset)}
                  >
                    <Plus size={12} color={alreadyExists ? colors.textMuted : colors.amber} />
                    <Text
                      style={[
                        s.presetChipText,
                        alreadyExists && { color: colors.textMuted },
                      ]}
                    >
                      {preset}
                    </Text>
                    {alreadyExists && (
                      <CheckCircle2 size={12} color={colors.secondary} style={{ marginLeft: 2 }} />
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* Categories List */}
        <View style={{ marginBottom: 8 }}>
          <Text style={{ fontSize: 14, fontWeight: "800", color: colors.textMain, marginBottom: 10 }}>
            Configured Feed Types ({categories.length})
          </Text>

          {categories.length === 0 ? (
            <View style={[common.card, { alignItems: "center", paddingVertical: 36 }]}>
              <Layers size={36} color={colors.textMuted} style={{ marginBottom: 12 }} />
              <Text style={{ fontSize: 14, fontWeight: "700", color: colors.textMain, marginBottom: 4 }}>
                No Feed Types Configured
              </Text>
              <Text style={{ fontSize: 12, color: colors.textMuted, textAlign: "center", maxWidth: 260, marginBottom: 16 }}>
                Create your first feed category so workers and managers can select it when recording expenses.
              </Text>
              {canManage && (
                <TouchableOpacity style={s.addBtn} onPress={() => openAddModal()}>
                  <Text style={s.addBtnText}>+ Create Feed Category</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            categories.map((cat, idx) => (
              <View key={cat._id || idx} style={[common.card, { marginBottom: 10 }]}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 4 }}>
                      <Wheat size={16} color={colors.amber} />
                      <Text style={{ fontSize: 15, fontWeight: "800", color: colors.textMain }}>
                        {cat.name}
                      </Text>
                    </View>
                    {cat.description ? (
                      <Text style={{ fontSize: 12, color: colors.textMuted, marginTop: 2 }}>
                        {cat.description}
                      </Text>
                    ) : (
                      <Text style={{ fontSize: 11, color: colors.textMuted, fontStyle: "italic", marginTop: 2 }}>
                        Standard feed formulation
                      </Text>
                    )}
                  </View>

                  <View style={s.statusBadge}>
                    <Text style={s.statusBadgeText}>ACTIVE</Text>
                  </View>
                </View>

                {canManage && (
                  <View style={s.cardActions}>
                    <TouchableOpacity
                      style={s.actionBtn}
                      onPress={() => openEditModal(cat)}
                    >
                      <Pencil size={13} color={colors.brand} />
                      <Text style={[s.actionBtnText, { color: colors.brand }]}>Edit</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={s.actionBtn}
                      onPress={() => handleDeleteCategory(cat)}
                    >
                      <Trash2 size={13} color={colors.rose} />
                      <Text style={[s.actionBtnText, { color: colors.rose }]}>Delete</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* CREATE / EDIT MODAL */}
      <BaseModal visible={modalVisible} animationType="slide" transparent>
        <View style={s.modalOverlay}>
          <View style={s.modalContainer}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Wheat size={18} color={colors.amber} />
                <Text style={s.modalTitle}>
                  {isEditing ? "Edit Feed Category" : "Add New Feed Type"}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={{ padding: 4 }}>
                <X size={18} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <Text style={common.label}>Category / Formula Name *</Text>
            <TextInput
              style={common.input}
              placeholder="e.g. Broiler Finisher, Layer Starter"
              placeholderTextColor={colors.textMuted}
              value={categoryName}
              onChangeText={setCategoryName}
            />

            <Text style={common.label}>Description & Notes (Optional)</Text>
            <TextInput
              style={[common.input, { height: 75, textAlignVertical: "top" }]}
              multiline
              placeholder="e.g. 50kg bags, protein 21%, target age 1-14 days..."
              placeholderTextColor={colors.textMuted}
              value={categoryDesc}
              onChangeText={setCategoryDesc}
            />

            <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
              <TouchableOpacity
                style={s.cancelBtn}
                onPress={() => setModalVisible(false)}
              >
                <Text style={{ color: colors.textMuted, fontWeight: "700" }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={s.submitBtn}
                onPress={handleSaveCategory}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={s.submitBtnText}>
                    {isEditing ? "Update Category" : "Create Category"}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </BaseModal>
    </View>
  );
};

const s = StyleSheet.create({
  topHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingTop: STATUS_BAR_PADDING,
    paddingBottom: 14,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  backBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  headerTitle: { fontSize: 16, fontWeight: "900", color: colors.textMain },
  headerSub: { fontSize: 11, color: colors.textMuted, marginTop: 1 },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.amber,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addBtnText: { color: "#fff", fontWeight: "800", fontSize: 12 },
  infoBanner: {
    padding: 12,
    backgroundColor: "rgba(217, 164, 65, 0.08)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(217, 164, 65, 0.25)",
    marginBottom: 16,
  },
  presetChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: "rgba(217, 164, 65, 0.4)",
  },
  presetChipText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.textMain,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: "rgba(16, 185, 129, 0.15)",
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    color: colors.secondary,
  },
  cardActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 12,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 2,
    paddingHorizontal: 6,
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: "700",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "center",
    padding: 16,
  },
  modalContainer: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalTitle: { fontSize: 16, fontWeight: "800", color: colors.textMain },
  cancelBtn: {
    flex: 1,
    backgroundColor: colors.surfaceElevated,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  submitBtn: {
    flex: 1,
    backgroundColor: colors.amber,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  submitBtnText: { color: "#fff", fontWeight: "800", fontSize: 14 },
});
