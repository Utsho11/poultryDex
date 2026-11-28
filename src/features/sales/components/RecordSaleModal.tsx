import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useAuth } from "@features/auth";
import { apiFetch, showAlert } from "@core";
import { colors, common, tokens } from "@core/theme";
import { formatEggCount, getTodayDateString } from "@core/utils";
import { DatePickerInput, BaseModal } from "@core/components";
import {
  ShoppingCart,
  Bird,
  Egg,
  X,
  Check,
  ChevronDown,
  Search,
  AlertCircle,
} from "lucide-react-native";

export interface RecordSaleModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
  batchId?: string;
  batches?: any[];
}

function sanitizeIntegerInput(text: string): string {
  return text.replace(/[^0-9]/g, "");
}

function sanitizeDecimalInput(text: string): string {
  const cleaned = text.replace(/[^0-9.]/g, "");
  const parts = cleaned.split(".");
  if (parts.length <= 2) return cleaned;
  return `${parts[0]}.${parts.slice(1).join("")}`;
}

export const RecordSaleModal: React.FC<RecordSaleModalProps> = ({
  visible,
  onClose,
  onSuccess,
  batchId: propBatchId,
  batches: propBatches,
}) => {
  const { token, activeFarm } = useAuth();

  const isLayerFarm = activeFarm?.animalType === "layer";

  // Data sources
  const [batches, setBatches] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(false);

  // Form State
  const [selectedBatchId, setSelectedBatchId] = useState<string>(
    propBatchId || "",
  );
  const [batchDropdownOpen, setBatchDropdownOpen] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerDropdownOpen, setCustomerDropdownOpen] = useState(false);
  const [customerSearch, setCustomerSearch] = useState("");
  const [saleDate, setSaleDate] = useState(getTodayDateString());

  // Item category
  const [itemType, setItemType] = useState<"egg" | "chicken">(
    isLayerFarm ? "egg" : "chicken",
  );

  // Egg fields
  const [cratesInput, setCratesInput] = useState("0");
  const [looseEggsInput, setLooseEggsInput] = useState("0");
  const [eggUnit, setEggUnit] = useState<"tray" | "piece">("piece");

  // Chicken fields
  const [birdCountInput, setBirdCountInput] = useState("");
  const [weightKgInput, setWeightKgInput] = useState("");
  const [chickenUnit, setChickenUnit] = useState<"kg" | "bird">("kg");

  // Price & Payment
  const [unitPrice, setUnitPrice] = useState("");
  const [amountPaid, setAmountPaid] = useState("");
  const [amountPaidTouched, setAmountPaidTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const wasVisibleRef = useRef(false);
  const scrollViewRef = useRef<any>(null);

  const showError = (msg: string) => {
    setErrorMessage(msg);
    scrollViewRef.current?.scrollTo({ y: 0, animated: true });
  };

  // Load batches and customers only when modal transitions to visible
  useEffect(() => {
    if (!visible) {
      wasVisibleRef.current = false;
      return;
    }
    if (wasVisibleRef.current) return;
    wasVisibleRef.current = true;

    setErrorMessage(null);
    setSaleDate(getTodayDateString());
    setSelectedBatchId(propBatchId || "");
    setBatchDropdownOpen(false);
    setSelectedCustomerId("");
    setCustomerName("");
    setCustomerPhone("");
    setCustomerDropdownOpen(false);
    setCustomerSearch("");
    setItemType(isLayerFarm ? "egg" : "chicken");
    setCratesInput("0");
    setLooseEggsInput("0");
    setEggUnit("piece");
    setBirdCountInput("");
    setWeightKgInput("");
    setChickenUnit("kg");
    setUnitPrice("");
    setAmountPaid("");
    setAmountPaidTouched(false);

    const activePropBatches = Array.isArray(propBatches)
      ? propBatchId
        ? propBatches
        : propBatches.filter((b) => !b.status || b.status === "active")
      : [];

    setLoadingInitial(true);
    let batchFetchError: string | null = null;

    Promise.all([
      activePropBatches.length > 0
        ? Promise.resolve(activePropBatches)
        : apiFetch("/batches?status=active", {}, token).catch((err: any) => {
            batchFetchError = err?.message || "Failed to load active flocks.";
            return [];
          }),
      apiFetch("/customers", {}, token).catch(() => []),
    ])
      .then(([batchList, custList]) => {
        if (batchFetchError) {
          setErrorMessage(batchFetchError);
        }
        if (Array.isArray(batchList)) {
          const normalized = propBatchId
            ? batchList
            : batchList.filter((b) => !b.status || b.status === "active");
          setBatches(normalized);
          if (!propBatchId && normalized.length > 0) {
            setSelectedBatchId(normalized[0]._id);
            if (!isLayerFarm && normalized[0].type === "layer") {
              setItemType("egg");
            }
          } else if (propBatchId) {
            const preselected = normalized.find((b) => b._id === propBatchId);
            if (!isLayerFarm && preselected?.type === "layer") {
              setItemType("egg");
            }
          }
        }
        if (Array.isArray(custList)) {
          setCustomers(custList);
        }
      })
      .finally(() => setLoadingInitial(false));
  }, [visible, propBatchId, propBatches, isLayerFarm, token]);

  const selectedBatch = useMemo(
    () => batches.find((b) => b._id === selectedBatchId),
    [batches, selectedBatchId],
  );

  const allowEggs = isLayerFarm || selectedBatch?.type === "layer";

  useEffect(() => {
    if (!allowEggs && itemType === "egg") {
      setItemType("chicken");
      setUnitPrice("");
      setAmountPaid("");
      setAmountPaidTouched(false);
    }
  }, [allowEggs, itemType]);

  const selectedCustomerObj = useMemo(
    () => customers.find((c) => c._id === selectedCustomerId),
    [customers, selectedCustomerId],
  );

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        (c.name || "").toLowerCase().includes(q) ||
        (c.phone || "").toLowerCase().includes(q),
    );
  }, [customers, customerSearch]);

  // Egg calculation
  const crates = Math.max(0, parseInt(cratesInput, 10) || 0);
  const loose = Math.max(0, parseInt(looseEggsInput, 10) || 0);
  const totalEggs = crates * 30 + loose;

  // Chicken calculation
  const birds = Math.max(0, parseInt(birdCountInput, 10) || 0);
  const weight = Math.max(0, parseFloat(weightKgInput) || 0);

  // Unit price
  const price = Math.max(0, parseFloat(unitPrice) || 0);

  // Total invoice calculation
  const totalInvoice = useMemo(() => {
    if (itemType === "egg") {
      if (eggUnit === "tray") {
        return Math.round((totalEggs / 30) * price);
      }
      return Math.round(totalEggs * price);
    } else {
      if (chickenUnit === "kg") {
        return Math.round(weight * price);
      }
      return Math.round(birds * price);
    }
  }, [itemType, eggUnit, chickenUnit, totalEggs, price, weight, birds]);

  // Keep amountPaid synced to totalInvoice while untouched (including clearing back to "" when 0)
  useEffect(() => {
    if (!amountPaidTouched) {
      setAmountPaid(totalInvoice > 0 ? String(totalInvoice) : "");
    }
  }, [totalInvoice, amountPaidTouched]);

  const paidAmt = Math.max(0, parseFloat(amountPaid) || 0);
  const dueAmt = Math.max(0, totalInvoice - paidAmt);
  const isOverpaid = paidAmt > totalInvoice && totalInvoice > 0;

  const handleItemTypeChange = (nextType: "egg" | "chicken") => {
    if (nextType === itemType) return;
    setItemType(nextType);
    setUnitPrice("");
    setAmountPaid("");
    setAmountPaidTouched(false);
    setErrorMessage(null);
  };

  const handleSubmit = async () => {
    if (submitting) return;
    setErrorMessage(null);

    if (!selectedBatchId) {
      showError("Please select an active flock.");
      return;
    }

    if (!saleDate) {
      showError("Please select a sale date.");
      return;
    }

    if (itemType === "egg") {
      if (totalEggs <= 0) {
        showError("Please enter at least 1 egg (crates or loose eggs).");
        return;
      }
    } else {
      if (birds <= 0) {
        showError("Please enter the number of birds sold.");
        return;
      }
      if (selectedBatch && birds > Number(selectedBatch.currentCount || 0)) {
        showError(
          `Cannot sell ${birds} birds. ${selectedBatch.name} only has ${Number(
            selectedBatch.currentCount || 0,
          ).toLocaleString()} birds.`,
        );
        return;
      }
      if (chickenUnit === "kg" && weight <= 0) {
        showError("Please enter the total weight in kg.");
        return;
      }
    }

    if (price <= 0) {
      showError("Please enter a valid unit price.");
      return;
    }

    if (totalInvoice <= 0) {
      showError("Please enter valid quantity and unit price.");
      return;
    }

    if (paidAmt > totalInvoice) {
      showError(
        `Amount paid (৳${paidAmt.toLocaleString()}) cannot exceed total invoice (৳${totalInvoice.toLocaleString()}).`,
      );
      return;
    }

    const actualQty =
      itemType === "egg"
        ? totalEggs
        : chickenUnit === "kg"
          ? weight
          : birds;
    const unit = itemType === "egg" ? eggUnit : chickenUnit;

    const finalCustName = selectedCustomerObj
      ? selectedCustomerObj.name
      : customerName.trim();
    const finalCustPhone = selectedCustomerObj
      ? selectedCustomerObj.phone
      : customerPhone.trim();

    setSubmitting(true);
    try {
      await apiFetch(
        "/sales",
        {
          method: "POST",
          body: JSON.stringify({
            batchId: selectedBatchId,
            customerId: selectedCustomerId || undefined,
            customerName: finalCustName || undefined,
            customerPhone: finalCustPhone || undefined,
            items: [
              {
                type: itemType,
                quantity: actualQty,
                crates: itemType === "egg" ? crates : undefined,
                looseEggs: itemType === "egg" ? loose : undefined,
                birdCount: itemType === "chicken" ? birds : undefined,
                weightKg:
                  itemType === "chicken" && weight > 0 ? weight : undefined,
                unit,
                unitPrice: price,
              },
            ],
            // Top-level fallbacks for various controller versions
            itemType,
            quantity: actualQty,
            unitPrice: price,
            totalAmount: totalInvoice,
            amountPaid: paidAmt,
            date: saleDate,
          }),
        },
        token,
      );

      showAlert(
        "Success",
        `Sale of ৳${totalInvoice.toLocaleString()} recorded successfully!`,
      );
      onSuccess();
      onClose();
    } catch (err: any) {
      showError(err?.message || "Failed to record sale.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BaseModal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={s.modalOverlay}
      >
        <View style={s.modalContainer}>
          {/* Header */}
          <View style={s.headerRow}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: tokens.spacing.sm,
                flex: 1,
                paddingRight: tokens.spacing.sm,
              }}
            >
              <View style={s.iconBox}>
                <ShoppingCart size={18} color={colors.white} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.modalTitle}>Record Sale Invoice</Text>
                {selectedBatch && (
                  <Text
                    style={{ fontSize: 11, color: colors.textMuted }}
                    numberOfLines={1}
                  >
                    {selectedBatch.name} ({selectedBatch.breed})
                  </Text>
                )}
              </View>
            </View>
            <TouchableOpacity
              onPress={onClose}
              disabled={submitting}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <X size={20} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          {loadingInitial ? (
            <ActivityIndicator
              size="large"
              color={colors.brand}
              style={{ padding: 40 }}
            />
          ) : (
            <ScrollView
              ref={scrollViewRef}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              automaticallyAdjustKeyboardInsets={true}
              style={{ flexShrink: 1 }}
            >
              {errorMessage && (
                <View style={s.errorBanner}>
                  <AlertCircle
                    size={16}
                    color={colors.danger}
                    style={{ marginTop: 1 }}
                  />
                  <Text style={s.errorBannerText}>{errorMessage}</Text>
                </View>
              )}

              {/* Sale Date Input */}
              <DatePickerInput
                label="Sale Date *"
                value={saleDate}
                onChange={(d) => {
                  setErrorMessage(null);
                  setSaleDate(d);
                }}
                style={{ marginBottom: 14 }}
              />

              {/* Flock Selector (Dropdown, shown if not pre-locked) */}
              {!propBatchId &&
                (batches.length > 0 ? (
                  <View style={{ marginBottom: 14 }}>
                    <Text style={common.label}>Select Flock *</Text>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => {
                        setCustomerDropdownOpen(false);
                        setBatchDropdownOpen((prev) => !prev);
                      }}
                      style={[
                        s.dropdownTrigger,
                        batchDropdownOpen && s.dropdownTriggerActive,
                      ]}
                    >
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 8,
                          flex: 1,
                        }}
                      >
                        <Bird size={16} color={colors.brand} />
                        <Text
                          style={[
                            s.dropdownTriggerText,
                            !selectedBatch && { color: colors.textMuted },
                          ]}
                          numberOfLines={1}
                        >
                          {selectedBatch
                            ? `${selectedBatch.name} (${selectedBatch.breed})`
                            : "Select a flock..."}
                        </Text>
                      </View>
                      <ChevronDown size={18} color={colors.textMuted} />
                    </TouchableOpacity>

                    {batchDropdownOpen && (
                      <View style={s.dropdownPanel}>
                        <ScrollView
                          nestedScrollEnabled
                          style={{ maxHeight: 180 }}
                          keyboardShouldPersistTaps="handled"
                        >
                          {batches.map((b) => {
                            const isSel = selectedBatchId === b._id;
                            return (
                              <TouchableOpacity
                                key={b._id}
                                onPress={() => {
                                  setErrorMessage(null);
                                  setSelectedBatchId(b._id);
                                  setBatchDropdownOpen(false);
                                }}
                                style={[
                                  s.dropdownItem,
                                  isSel && s.dropdownItemSelected,
                                ]}
                              >
                                <View style={{ flex: 1, paddingRight: 8 }}>
                                  <Text
                                    style={[
                                      s.dropdownItemTitle,
                                      isSel && {
                                        fontWeight: "700",
                                        color: colors.brand,
                                      },
                                    ]}
                                    numberOfLines={1}
                                  >
                                    {b.name} ({b.breed})
                                  </Text>
                                  <Text style={s.dropdownItemSub}>
                                    Birds:{" "}
                                    {Number(
                                      b.currentCount || 0,
                                    ).toLocaleString()}
                                  </Text>
                                </View>
                                {isSel && (
                                  <Check size={15} color={colors.brand} />
                                )}
                              </TouchableOpacity>
                            );
                          })}
                        </ScrollView>
                      </View>
                    )}
                  </View>
                ) : (
                  <View style={s.emptyFlockBox}>
                    <Text style={s.emptyFlockText}>
                      No active flocks found. Please create an active flock
                      first.
                    </Text>
                  </View>
                ))}

              {/* Customer Selector (Searchable Dropdown) */}
              <Text style={common.label}>Customer (Select or Walk-in)</Text>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  setBatchDropdownOpen(false);
                  setCustomerDropdownOpen((prev) => !prev);
                }}
                style={[
                  s.dropdownTrigger,
                  customerDropdownOpen && s.dropdownTriggerActive,
                  { marginBottom: customerDropdownOpen ? 6 : 10 },
                ]}
              >
                <Text
                  style={[
                    s.dropdownTriggerText,
                    !selectedCustomerObj && { color: colors.textMuted },
                  ]}
                  numberOfLines={1}
                >
                  {selectedCustomerObj
                    ? `${selectedCustomerObj.name}${
                        selectedCustomerObj.phone
                          ? ` (${selectedCustomerObj.phone})`
                          : ""
                      }`
                    : "Walk-in / New Customer"}
                </Text>
                <ChevronDown size={18} color={colors.textMuted} />
              </TouchableOpacity>

              {customerDropdownOpen && (
                <View style={[s.dropdownPanel, { marginBottom: 12 }]}>
                  <View style={s.searchBox}>
                    <Search size={15} color={colors.textMuted} />
                    <TextInput
                      style={s.searchInput}
                      placeholder="Search customer by name or phone..."
                      placeholderTextColor={colors.textMuted}
                      value={customerSearch}
                      onChangeText={setCustomerSearch}
                    />
                    {customerSearch.length > 0 && (
                      <TouchableOpacity
                        onPress={() => setCustomerSearch("")}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <X size={15} color={colors.textMuted} />
                      </TouchableOpacity>
                    )}
                  </View>

                  <ScrollView
                    nestedScrollEnabled
                    style={{ maxHeight: 190 }}
                    keyboardShouldPersistTaps="handled"
                  >
                    <TouchableOpacity
                      onPress={() => {
                        setSelectedCustomerId("");
                        setCustomerName("");
                        setCustomerPhone("");
                        setCustomerSearch("");
                        setCustomerDropdownOpen(false);
                      }}
                      style={[
                        s.dropdownItem,
                        !selectedCustomerId && s.dropdownItemSelected,
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 13,
                          fontWeight: !selectedCustomerId ? "700" : "500",
                          color: !selectedCustomerId
                            ? colors.brand
                            : colors.textMain,
                        }}
                      >
                        Walk-in / New Customer
                      </Text>
                      {!selectedCustomerId && (
                        <Check size={15} color={colors.brand} />
                      )}
                    </TouchableOpacity>

                    {filteredCustomers.length === 0 ? (
                      <Text style={s.emptySearchText}>
                        No matching customers found.
                      </Text>
                    ) : (
                      filteredCustomers.map((c) => {
                        const isSel = selectedCustomerId === c._id;
                        return (
                          <TouchableOpacity
                            key={c._id}
                            onPress={() => {
                              setSelectedCustomerId(c._id);
                              setCustomerName(c.name);
                              setCustomerPhone(c.phone || "");
                              setCustomerSearch("");
                              setCustomerDropdownOpen(false);
                            }}
                            style={[
                              s.dropdownItem,
                              isSel && s.dropdownItemSelected,
                            ]}
                          >
                            <View style={{ flex: 1, paddingRight: 8 }}>
                              <Text
                                style={[
                                  s.dropdownItemTitle,
                                  isSel && {
                                    fontWeight: "700",
                                    color: colors.brand,
                                  },
                                ]}
                                numberOfLines={1}
                              >
                                {c.name}
                              </Text>
                              {c.phone ? (
                                <Text style={s.dropdownItemSub}>
                                  {c.phone}
                                </Text>
                              ) : null}
                            </View>
                            <View
                              style={{
                                flexDirection: "row",
                                alignItems: "center",
                                gap: 6,
                              }}
                            >
                              {Number(c.totalDue || 0) > 0 && (
                                <Text
                                  style={{
                                    fontSize: 11,
                                    fontWeight: "700",
                                    color: colors.danger,
                                    fontVariant: tokens.typography.tabularNums,
                                  }}
                                >
                                  Due: ৳{Number(c.totalDue).toLocaleString()}
                                </Text>
                              )}
                              {isSel && (
                                <Check size={15} color={colors.brand} />
                              )}
                            </View>
                          </TouchableOpacity>
                        );
                      })
                    )}
                  </ScrollView>
                </View>
              )}

              {/* Walk-in Customer Inputs */}
              {!selectedCustomerId && (
                <View
                  style={{ flexDirection: "row", gap: 8, marginBottom: 14 }}
                >
                  <TextInput
                    style={[common.input, { flex: 1, marginBottom: 0 }]}
                    placeholder="Customer Name (Optional)"
                    placeholderTextColor={colors.textMuted}
                    value={customerName}
                    onChangeText={setCustomerName}
                  />
                  <TextInput
                    style={[common.input, { flex: 1, marginBottom: 0 }]}
                    placeholder="Phone (Optional)"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="phone-pad"
                    value={customerPhone}
                    onChangeText={setCustomerPhone}
                  />
                </View>
              )}

              {/* Item Type Selector (Layer farm/flock allows both Egg & Chicken; Broiler is Chicken only) */}
              {allowEggs && (
                <View style={{ marginBottom: 14 }}>
                  <Text style={common.label}>Item Category</Text>
                  <View style={{ flexDirection: "row", gap: 10, marginTop: 4 }}>
                    <TouchableOpacity
                      style={[
                        s.categoryBtn,
                        itemType === "egg" && s.categoryBtnActiveEgg,
                      ]}
                      onPress={() => handleItemTypeChange("egg")}
                    >
                      <Egg
                        size={15}
                        color={
                          itemType === "egg"
                            ? colors.secondary
                            : colors.textMuted
                        }
                      />
                      <Text
                        style={[
                          s.categoryBtnText,
                          itemType === "egg" && { color: colors.secondary },
                        ]}
                      >
                        Layer Eggs
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        s.categoryBtn,
                        itemType === "chicken" && s.categoryBtnActiveChicken,
                      ]}
                      onPress={() => handleItemTypeChange("chicken")}
                    >
                      <Bird
                        size={15}
                        color={
                          itemType === "chicken"
                            ? colors.brand
                            : colors.textMuted
                        }
                      />
                      <Text
                        style={[
                          s.categoryBtnText,
                          itemType === "chicken" && { color: colors.brand },
                        ]}
                      >
                        Birds / Chickens
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {/* Quantity & Unit Pricing Section */}
              {itemType === "egg" ? (
                <View style={s.detailsCard}>
                  <View
                    style={{ flexDirection: "row", gap: 10, marginBottom: 10 }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={common.label}>Full Crates (30 eggs)</Text>
                      <TextInput
                        style={common.input}
                        keyboardType="number-pad"
                        selectTextOnFocus
                        placeholder="0"
                        placeholderTextColor={colors.textMuted}
                        value={cratesInput}
                        onChangeText={(t) => {
                          setErrorMessage(null);
                          setCratesInput(sanitizeIntegerInput(t));
                        }}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={common.label}>Loose Eggs</Text>
                      <TextInput
                        style={common.input}
                        keyboardType="number-pad"
                        selectTextOnFocus
                        placeholder="0"
                        placeholderTextColor={colors.textMuted}
                        value={looseEggsInput}
                        onChangeText={(t) => {
                          setErrorMessage(null);
                          setLooseEggsInput(sanitizeIntegerInput(t));
                        }}
                      />
                    </View>
                  </View>

                  <View
                    style={{ flexDirection: "row", gap: 10, marginBottom: 10 }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={common.label}>Pricing Unit</Text>
                      <TouchableOpacity
                        style={[common.input, { justifyContent: "center" }]}
                        onPress={() =>
                          setEggUnit(eggUnit === "piece" ? "tray" : "piece")
                        }
                      >
                        <Text
                          style={{ fontWeight: "800", color: colors.textMain }}
                        >
                          {eggUnit === "tray"
                            ? "Per Crate (৳)"
                            : "Per Piece (৳)"}
                        </Text>
                      </TouchableOpacity>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={common.label}>Unit Price (৳) *</Text>
                      <TextInput
                        style={common.input}
                        keyboardType="decimal-pad"
                        placeholder={eggUnit === "tray" ? "330" : "11"}
                        placeholderTextColor={colors.textMuted}
                        value={unitPrice}
                        onChangeText={(t) => {
                          setErrorMessage(null);
                          setUnitPrice(sanitizeDecimalInput(t));
                        }}
                      />
                    </View>
                  </View>

                  <View style={s.qtySummaryBox}>
                    <Text
                      style={{
                        color: colors.secondary,
                        fontWeight: "800",
                        fontSize: 12,
                        fontVariant: tokens.typography.tabularNums,
                      }}
                    >
                      Total Eggs: {formatEggCount(totalEggs)} ({totalEggs} eggs)
                    </Text>
                  </View>
                </View>
              ) : (
                <View style={s.detailsCard}>
                  <View
                    style={{ flexDirection: "row", gap: 10, marginBottom: 10 }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={common.label}>Bird Count (Qty) *</Text>
                      <TextInput
                        style={common.input}
                        keyboardType="number-pad"
                        placeholder="50"
                        placeholderTextColor={colors.textMuted}
                        value={birdCountInput}
                        onChangeText={(t) => {
                          setErrorMessage(null);
                          setBirdCountInput(sanitizeIntegerInput(t));
                        }}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={common.label}>
                        Total Weight (kg){chickenUnit === "kg" ? " *" : ""}
                      </Text>
                      <TextInput
                        style={common.input}
                        keyboardType="decimal-pad"
                        placeholder="100.5"
                        placeholderTextColor={colors.textMuted}
                        value={weightKgInput}
                        onChangeText={(t) => {
                          setErrorMessage(null);
                          setWeightKgInput(sanitizeDecimalInput(t));
                        }}
                      />
                    </View>
                  </View>

                  <View
                    style={{ flexDirection: "row", gap: 10, marginBottom: 10 }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={common.label}>Pricing Unit</Text>
                      <TouchableOpacity
                        style={[common.input, { justifyContent: "center" }]}
                        onPress={() =>
                          setChickenUnit(chickenUnit === "kg" ? "bird" : "kg")
                        }
                      >
                        <Text
                          style={{ fontWeight: "800", color: colors.textMain }}
                        >
                          {chickenUnit === "kg" ? "Per kg (৳)" : "Per Bird (৳)"}
                        </Text>
                      </TouchableOpacity>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={common.label}>Unit Price (৳) *</Text>
                      <TextInput
                        style={common.input}
                        keyboardType="decimal-pad"
                        placeholder={chickenUnit === "kg" ? "180" : "350"}
                        placeholderTextColor={colors.textMuted}
                        value={unitPrice}
                        onChangeText={(t) => {
                          setErrorMessage(null);
                          setUnitPrice(sanitizeDecimalInput(t));
                        }}
                      />
                    </View>
                  </View>

                  <View
                    style={[
                      s.qtySummaryBox,
                      { backgroundColor: "rgba(61, 107, 140, 0.12)" },
                    ]}
                  >
                    <Text
                      style={{
                        color: colors.blue,
                        fontWeight: "800",
                        fontSize: 12,
                        fontVariant: tokens.typography.tabularNums,
                      }}
                    >
                      Total Poultry: {birds} birds ({weight} kg)
                      {selectedBatch
                        ? ` · Flock: ${Number(selectedBatch.currentCount || 0).toLocaleString()} left`
                        : ""}
                    </Text>
                  </View>
                </View>
              )}

              {/* Financial Calculation Breakdown */}
              <View style={s.financeCard}>
                <View style={common.row}>
                  <Text style={s.financeLabel}>Total Invoice Amount:</Text>
                  <Text style={s.financeTotal}>
                    ৳{totalInvoice.toLocaleString()}
                  </Text>
                </View>

                <Text style={[common.label, { marginTop: 10 }]}>
                  Amount Paid Now (৳)
                </Text>
                <TextInput
                  style={[
                    common.input,
                    {
                      backgroundColor: colors.surface,
                      marginBottom: 6,
                      borderColor: isOverpaid ? colors.danger : colors.border,
                    },
                  ]}
                  keyboardType="decimal-pad"
                  placeholder="0"
                  placeholderTextColor={colors.textMuted}
                  value={amountPaid}
                  onChangeText={(text) => {
                    setErrorMessage(null);
                    setAmountPaidTouched(true);
                    setAmountPaid(sanitizeDecimalInput(text));
                  }}
                />
                {isOverpaid && (
                  <Text
                    style={{
                      fontSize: 11,
                      color: colors.danger,
                      fontWeight: "600",
                      marginBottom: 4,
                    }}
                  >
                    Amount paid cannot exceed total invoice amount.
                  </Text>
                )}

                <View style={[common.row, { marginTop: 6 }]}>
                  <Text style={s.financeLabel}>Remaining Due:</Text>
                  <Text
                    style={[
                      s.financeDue,
                      { color: dueAmt > 0 ? colors.rose : colors.secondary },
                    ]}
                  >
                    ৳{dueAmt.toLocaleString()}
                  </Text>
                </View>
              </View>
            </ScrollView>
          )}

          {/* Action Buttons */}
          <View style={s.btnRow}>
            <TouchableOpacity
              style={s.cancelBtn}
              onPress={onClose}
              disabled={submitting}
            >
              <Text style={s.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                s.submitBtn,
                (submitting || loadingInitial || !selectedBatchId) && {
                  opacity: 0.6,
                },
              ]}
              onPress={handleSubmit}
              disabled={submitting || loadingInitial || !selectedBatchId}
            >
              {submitting ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <>
                  <Check size={16} color={colors.white} />
                  <Text style={s.submitBtnText}>Confirm Sale</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </BaseModal>
  );
};

const s = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(45, 42, 38, 0.65)",
    justifyContent: "center",
    padding: tokens.spacing.lg,
  },
  modalContainer: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: tokens.spacing.xl,
    maxHeight: "90%",
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: tokens.spacing.lg,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  iconBox: {
    backgroundColor: colors.brand,
    padding: 6,
    borderRadius: tokens.radii.sm,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: colors.textMain,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: tokens.spacing.sm,
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: tokens.radii.sm,
    padding: 10,
    marginBottom: tokens.spacing.md,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: "600",
    color: colors.danger,
    lineHeight: 17,
  },
  dropdownTrigger: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: tokens.radii.sm,
    paddingHorizontal: tokens.spacing.md,
    minHeight: 46,
    marginTop: 4,
  },
  dropdownTriggerActive: {
    borderColor: colors.brand,
  },
  dropdownTriggerText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textMain,
    flex: 1,
  },
  dropdownPanel: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: tokens.radii.sm,
    marginTop: 6,
    overflow: "hidden",
  },
  dropdownItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  dropdownItemSelected: {
    backgroundColor: colors.surfaceElevated,
  },
  dropdownItemTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textMain,
  },
  dropdownItemSub: {
    fontSize: 11,
    color: colors.textMuted,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surfaceElevated,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    fontSize: 13,
    color: colors.textMain,
  },
  emptySearchText: {
    padding: 14,
    fontSize: 12,
    color: colors.textMuted,
    textAlign: "center",
  },
  emptyFlockBox: {
    backgroundColor: colors.warningBg,
    borderWidth: 1,
    borderColor: colors.warning,
    borderRadius: tokens.radii.sm,
    padding: 10,
    marginBottom: 14,
  },
  emptyFlockText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.textMain,
  },
  categoryBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
    backgroundColor: colors.surfaceElevated,
  },
  categoryBtnActiveEgg: {
    borderColor: colors.secondary,
    backgroundColor: "rgba(74, 124, 89, 0.15)",
  },
  categoryBtnActiveChicken: {
    borderColor: colors.brand,
    backgroundColor: "rgba(199, 81, 31, 0.15)",
  },
  categoryBtnText: {
    fontSize: 13,
    fontWeight: "800",
    color: colors.textMuted,
  },
  detailsCard: {
    backgroundColor: colors.surfaceElevated,
    padding: tokens.spacing.md,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  qtySummaryBox: {
    backgroundColor: "rgba(74, 124, 89, 0.12)",
    padding: tokens.spacing.sm,
    borderRadius: 6,
    alignItems: "center",
  },
  financeCard: {
    backgroundColor: colors.surfaceElevated,
    padding: 14,
    borderRadius: tokens.radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  financeLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.textMuted,
  },
  financeTotal: {
    fontSize: 16,
    fontWeight: "900",
    color: colors.textMain,
    fontVariant: tokens.typography.tabularNums,
  },
  financeDue: {
    fontSize: 15,
    fontWeight: "800",
    fontVariant: tokens.typography.tabularNums,
  },
  btnRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: colors.surfaceElevated,
    padding: 13,
    borderRadius: 10,
    alignItems: "center",
    minHeight: 46,
    justifyContent: "center",
  },
  cancelBtnText: {
    color: colors.textMain,
    fontWeight: "700",
    fontSize: 14,
  },
  submitBtn: {
    flex: 2,
    backgroundColor: colors.brand,
    padding: 13,
    borderRadius: 10,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
    minHeight: 46,
  },
  submitBtnText: {
    color: colors.white,
    fontWeight: "800",
    fontSize: 14,
  },
});
