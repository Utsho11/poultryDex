import React, { useEffect, useState, useCallback, useMemo } from "react";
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
import { Picker } from "@react-native-picker/picker";
import { useAuth } from '@features/auth';
import { apiFetch, showAlert } from '@core';
import { colors, common } from '@core/theme';
import { formatDate, getTodayDateString } from '@core/utils';
import { DatePickerInput, BaseModal } from '@core/components';
import {
  Plus,
  CircleDollarSign,
  Bird,
  User,
  Package,
  Wheat,
  Calendar,
  Trash2,
  HeartPulse,
  Filter,
  Pencil,
  Zap,
  Pill,
  Stethoscope,
  HardHat,
  Lightbulb,
  Wrench,
  FileText,
  AlertTriangle,
  Syringe,
  X,
  Layers,
  Settings,
} from "lucide-react-native";
import { IFeedCategory } from '@types';

const OTHER_CATEGORIES = [
  "medicine",
  "labor",
  "utility",
  "equipment",
  "other",
];

const HEALTH_TYPES = ["vaccination", "checkup", "injection", "treatment"];

const categoryColor: Record<string, string> = {
  feed: colors.amber,
  medicine: colors.blue,
  labor: "#f59e0b",
  utility: colors.purple,
  equipment: "#14b8a6",
  other: colors.textMuted,
};

export const ExpensesScreen: React.FC = () => {
  const { token, user, activeFarm } = useAuth();
  const [activeTab, setActiveTab] = useState<"expenses" | "health">("expenses");
  const [expenses, setExpenses] = useState<any[]>([]);
  const [health, setHealth] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [dailyLogs, setDailyLogs] = useState<any[]>([]);
  const [feedCategories, setFeedCategories] = useState<IFeedCategory[]>([]);
  const [teamWorkers, setTeamWorkers] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const canManage = user?.role === "owner" || user?.role === "manager";

  // Filters for Expense History
  const [filterBatchId, setFilterBatchId] = useState<string>("all");
  const [filterCategory, setFilterCategory] = useState<string>("all");

  // Expense entry flow: 'feed' or 'other'
  const [expenseFlow, setExpenseFlow] = useState<"feed" | "other">("feed");
  const [expModal, setExpModal] = useState(false);
  const [editExpModal, setEditExpModal] = useState(false);
  const [editingExpId, setEditingExpId] = useState("");
  const [expBatchId, setExpBatchId] = useState("");
  const [expWorkerId, setExpWorkerId] = useState("");
  const [expCategory, setExpCategory] = useState("medicine");
  const [selectedFeedCategoryId, setSelectedFeedCategoryId] = useState("");
  const [stockBags, setStockBags] = useState("10");
  const [bagPrice, setBagPrice] = useState("2500");
  const [expAmount, setExpAmount] = useState("");
  const [expDate, setExpDate] = useState(
    getTodayDateString(),
  );
  const [expNote, setExpNote] = useState("");
  const [expSubmitting, setExpSubmitting] = useState(false);

  // Health form
  const [healthModal, setHealthModal] = useState(false);
  const [healthBatchId, setHealthBatchId] = useState("");
  const [healthDate, setHealthDate] = useState(
    getTodayDateString(),
  );
  const [healthType, setHealthType] = useState("vaccination");
  const [healthDesc, setHealthDesc] = useState("");
  const [healthMedicine, setHealthMedicine] = useState("");
  const [healthVet, setHealthVet] = useState("");
  const [healthSubmitting, setHealthSubmitting] = useState(false);

  const load = useCallback(async () => {
    try {
      const [expData, healthData, batchData, usersData, logsData, feedCatData] =
        await Promise.all([
          apiFetch("/expenses", {}, token),
          apiFetch("/health-records", {}, token),
          apiFetch("/batches", {}, token),
          apiFetch("/users", {}, token),
          apiFetch("/logs", {}, token),
          apiFetch("/feed-categories", {}, token).catch(() => []),
        ]);

      setExpenses(expData || []);
      setHealth(healthData || []);
      setBatches(batchData || []);
      setDailyLogs(logsData || []);
      setTeamWorkers((usersData || []).filter((u: any) => u.role === "worker"));

      const cats = feedCatData || [];
      setFeedCategories(cats);
      if (cats.length > 0 && !selectedFeedCategoryId) {
        setSelectedFeedCategoryId(cats[0]._id);
      }

      if (batchData.length > 0) {
        if (!expBatchId) setExpBatchId(batchData[0]._id);
        if (!healthBatchId) setHealthBatchId(batchData[0]._id);
      }
    } catch (err: any) {
      showAlert("Error", err.message);
    } finally {
      setRefreshing(false);
    }
  }, [token, activeFarm?._id, expBatchId, healthBatchId, selectedFeedCategoryId]);

  useEffect(() => {
    load();
  }, [load]);

  // Keep bags & price calculated in real-time
  useEffect(() => {
    if (expenseFlow === "feed") {
      const bags = Number(stockBags || 0);
      const price = Number(bagPrice || 0);
      if (bags > 0 && price > 0) {
        setExpAmount(String(bags * price));
      }
    }
  }, [stockBags, bagPrice, expenseFlow]);

  useEffect(() => {
    if (expenseFlow === "other" && expCategory === "labor" && expBatchId) {
      const selectedBatch = batches.find((b) => b._id === expBatchId);
      const batchWorkerIds = (selectedBatch?.assignedWorkerIds || []).map(
        (id: any) => String(id?._id || id),
      );
      const workers = teamWorkers.filter((w) =>
        batchWorkerIds.includes(String(w._id)),
      );
      if (workers.length > 0) {
        setExpWorkerId(workers[0]._id);
      } else {
        setExpWorkerId("");
      }
    }
  }, [expenseFlow, expCategory, expBatchId, batches, teamWorkers]);

  const { combinedExpenses, filteredList, avgFeedCostPerKg } = useMemo(() => {
    const totalFeedExpAmount = expenses
      .filter((e) => e.category === "feed" || e.expenseType === "feed")
      .reduce((acc, e) => acc + (Number(e.amount) || 0), 0);
    const totalFeedExpKg = expenses
      .filter((e) => e.category === "feed" || e.expenseType === "feed")
      .reduce(
        (acc, e) =>
          acc + (Number(e.feedKg) || Number(e.feedBags) * 50 || 0),
        0,
      );
    const avgCost = totalFeedExpKg > 0 ? totalFeedExpAmount / totalFeedExpKg : 50;

    // Feed consumption expense entries from daily logs
    const feedConsumptionEntries = dailyLogs
      .filter((l: any) => Number(l.feedGivenKg) > 0)
      .map((l: any) => {
        const feedKg = Number(l.feedGivenKg) || 0;
        const feedBags = Number((feedKg / 50).toFixed(1));
        const amount = Math.round(feedKg * avgCost);
        const bId = String(l.batchId?._id || l.batchId);
        return {
          _id: `feed-consumed-${l._id}`,
          batchId: bId,
          date: l.date,
          category: "feed_consumption",
          expenseType: "feed",
          amount: amount,
          note: `Feed Consumed: ${feedKg} kg (${feedBags} bags @ ৳${avgCost.toFixed(1)}/kg)`,
          isFeedConsumption: true,
          feedKg,
          feedBags,
        };
      });

    const combined = [
      ...expenses,
      ...feedConsumptionEntries,
    ].sort(
      (a, b) =>
        new Date(b.date).getTime() - new Date(a.date).getTime(),
    );

    const filtered = combined.filter((exp) => {
      const eBatchId =
        typeof exp.batchId === "object"
          ? String((exp.batchId as any)?._id)
          : String(exp.batchId || "");
      if (
        filterBatchId !== "all" &&
        eBatchId !== String(filterBatchId)
      )
        return false;

      if (filterCategory !== "all") {
        if (filterCategory === "feed") {
          if (
            exp.category !== "feed" &&
            exp.expenseType !== "feed" &&
            exp.category !== "feed_consumption"
          )
            return false;
        } else if (filterCategory.startsWith("feed_cat_")) {
          const targetCatId = filterCategory.replace("feed_cat_", "");
          const expCatId =
            typeof exp.feedCategoryId === "object"
              ? String(exp.feedCategoryId?._id)
              : String(exp.feedCategoryId || "");
          if (expCatId !== targetCatId) return false;
        } else if (exp.category !== filterCategory) {
          return false;
        }
      }
      return true;
    });

    return { combinedExpenses: combined, filteredList: filtered, avgFeedCostPerKg: avgCost };
  }, [expenses, dailyLogs, filterBatchId, filterCategory]);

  // Create Expense Handler (Divided into Feed vs Other)
  const handleCreateExpense = async () => {
    if (!expDate) {
      showAlert("Error", "Date is required");
      return;
    }

    setExpSubmitting(true);
    try {
      if (expenseFlow === "feed") {
        if (!selectedFeedCategoryId) {
          showAlert(
            "Feed Category Required",
            "Please select a Feed Category / Type. If none exist, please create one first.",
          );
          setExpSubmitting(false);
          return;
        }

        const bagsNum = Number(stockBags || 0);
        const priceNum = Number(bagPrice || 0);
        const calculatedAmount = expAmount ? Number(expAmount) : bagsNum * priceNum;

        if (bagsNum <= 0 || calculatedAmount <= 0) {
          showAlert(
            "Error",
            "Please enter valid Bags count and Price per Bag.",
          );
          setExpSubmitting(false);
          return;
        }

        // 1. Post to Feed Expenses
        await apiFetch(
          "/expenses",
          {
            method: "POST",
            body: JSON.stringify({
              expenseType: "feed",
              category: "feed",
              feedCategoryId: selectedFeedCategoryId,
              amount: calculatedAmount,
              feedBags: bagsNum,
              feedKg: bagsNum * 50,
              costPerBag: priceNum || (bagsNum > 0 ? Math.round(calculatedAmount / bagsNum) : undefined),
              currency: "BDT",
              date: expDate,
              note: expNote,
            }),
          },
          token,
        );

        // 2. Also sync to Feed Stock inventory
        await apiFetch(
          "/feed-stock",
          {
            method: "POST",
            body: JSON.stringify({
              feedCategoryId: selectedFeedCategoryId,
              bagPrice: priceNum || (bagsNum > 0 ? Math.round(calculatedAmount / bagsNum) : 0),
              bags: bagsNum,
              date: expDate,
              note: expNote ? `Purchase: ${expNote}` : undefined,
            }),
          },
          token,
        ).catch(() => {});

        showAlert("Success", "Feed expense recorded successfully");
      } else {
        // Other Expense
        if (!expBatchId) {
          showAlert("Error", "Please select a target Flock / Batch.");
          setExpSubmitting(false);
          return;
        }
        if (!expAmount || Number(expAmount) <= 0) {
          showAlert("Error", "Valid expense amount is required");
          setExpSubmitting(false);
          return;
        }
        if (expCategory === "labor") {
          const selectedBatch = batches.find((b) => b._id === expBatchId);
          const batchWorkerIds = (selectedBatch?.assignedWorkerIds || []).map(
            (id: any) => String(id?._id || id),
          );
          if (!selectedBatch || batchWorkerIds.length === 0) {
            showAlert(
              "Worker Required",
              "Cannot add labor expense to this batch because no workers are assigned to this flock/batch. Please assign a worker to the batch first.",
            );
            setExpSubmitting(false);
            return;
          }
          if (!expWorkerId) {
            showAlert(
              "Worker Required",
              "Please select an assigned worker/laborer receiving this payment.",
            );
            setExpSubmitting(false);
            return;
          }
        }

        await apiFetch(
          "/expenses",
          {
            method: "POST",
            body: JSON.stringify({
              expenseType: "other",
              batchId: expBatchId,
              workerId: expCategory === "labor" ? expWorkerId : undefined,
              category: expCategory,
              amount: Number(expAmount),
              currency: "BDT",
              date: expDate,
              note: expNote,
            }),
          },
          token,
        );

        showAlert("Success", "Farm expense recorded successfully");
      }

      setExpModal(false);
      setExpAmount("");
      setExpNote("");
      load();
    } catch (err: any) {
      showAlert("Error", err.message);
    } finally {
      setExpSubmitting(false);
    }
  };

  const openEditModal = (exp: any) => {
    setEditingExpId(exp._id);
    setExpBatchId(
      typeof exp.batchId === "object" ? exp.batchId._id : exp.batchId || "",
    );
    const isFeed = exp.category === "feed" || exp.expenseType === "feed";
    setExpenseFlow(isFeed ? "feed" : "other");
    setExpCategory(isFeed ? "medicine" : exp.category);
    if (exp.feedCategoryId) {
      setSelectedFeedCategoryId(
        typeof exp.feedCategoryId === "object"
          ? exp.feedCategoryId._id
          : exp.feedCategoryId,
      );
    }
    setExpAmount(String(exp.amount || ""));
    setExpDate(exp.date || getTodayDateString());
    setExpNote(exp.note || "");
    setStockBags(String(exp.feedBags || 10));
    setBagPrice(
      String(
        exp.costPerBag ||
          (exp.feedBags ? Math.round(exp.amount / exp.feedBags) : 2500),
      ),
    );
    if (exp.workerId) {
      setExpWorkerId(
        typeof exp.workerId === "object" ? exp.workerId._id : exp.workerId,
      );
    }
    setEditExpModal(true);
  };

  const handleUpdateExpense = async () => {
    if (!expDate) {
      showAlert("Error", "Date is required");
      return;
    }
    if (!expAmount || Number(expAmount) <= 0) {
      showAlert("Error", "Valid amount is required");
      return;
    }

    setExpSubmitting(true);
    try {
      const isFeed = expenseFlow === "feed";
      const payload: any = {
        expenseType: isFeed ? "feed" : "other",
        category: isFeed ? "feed" : expCategory,
        batchId: isFeed ? undefined : expBatchId || undefined,
        amount: Number(expAmount),
        date: expDate,
        note: expNote,
      };

      if (isFeed) {
        payload.feedCategoryId = selectedFeedCategoryId;
        payload.feedBags = Number(stockBags || 0);
        payload.feedKg = Number(stockBags || 0) * 50;
        payload.costPerBag = Number(bagPrice || 0);
      } else {
        payload.workerId = expCategory === "labor" ? expWorkerId : undefined;
      }

      await apiFetch(
        `/expenses/${editingExpId}`,
        {
          method: "PUT",
          body: JSON.stringify(payload),
        },
        token,
      );

      showAlert("Success", "Expense updated successfully");
      setEditExpModal(false);
      load();
    } catch (err: any) {
      showAlert("Error", err.message);
    } finally {
      setExpSubmitting(false);
    }
  };

  const handleDeleteExpense = async (id: string) => {
    showAlert(
      "Confirm Delete",
      "Are you sure you want to delete this expense record?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await apiFetch(`/expenses/${id}`, { method: "DELETE" }, token);
              showAlert("Success", "Expense record deleted");
              load();
            } catch (err: any) {
              showAlert("Error", err.message);
            }
          },
        },
      ],
    );
  };

  const handleCreateHealth = async () => {
    if (!healthBatchId) {
      showAlert("Error", "Please select a target Flock / Batch.");
      return;
    }
    if (!healthDesc || !healthVet) {
      showAlert("Error", "Description and vet name required");
      return;
    }
    if (!healthDate) {
      showAlert("Error", "Date is required");
      return;
    }

    setHealthSubmitting(true);
    try {
      await apiFetch(
        "/health-records",
        {
          method: "POST",
          body: JSON.stringify({
            batchId: healthBatchId,
            date: healthDate,
            type: healthType,
            description: healthDesc,
            medicineUsed: healthMedicine,
            performedBy: healthVet,
          }),
        },
        token,
      );
      setHealthModal(false);
      setHealthDesc("");
      setHealthMedicine("");
      setHealthVet("");
      load();
    } catch (err: any) {
      showAlert("Error", err.message);
    } finally {
      setHealthSubmitting(false);
    }
  };

  const totalExpenses = expenses.reduce((a, e) => a + Number(e.amount || 0), 0);

  return (
    <View style={common.screen}>
      {/* Tabs */}
      <View style={s.tabBar}>
        {(["expenses", "health"] as const).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[s.tab, activeTab === tab && s.tabActive]}
            onPress={() => setActiveTab(tab)}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              {tab === "expenses" ? (
                <CircleDollarSign size={14} color={activeTab === tab ? colors.brand : colors.textMuted} />
              ) : (
                <HeartPulse size={14} color={activeTab === tab ? colors.brand : colors.textMuted} />
              )}
              <Text style={[s.tabText, activeTab === tab && s.tabTextActive]}>
                {tab === "expenses" ? "Expenses" : "Health Records"}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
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
            tintColor={colors.brand}
          />
        }
      >
        {activeTab === "expenses" ? (
          <>
            <View style={[common.row, { marginBottom: 12 }]}>
              <View>
                <Text style={common.sectionTitle}>Farm & Batch Expenses</Text>
                <Text style={common.sectionSubtitle}>
                  Total: ৳{totalExpenses.toLocaleString()}
                </Text>
              </View>
              {canManage && (
                <TouchableOpacity
                  style={s.addBtn}
                  onPress={() => setExpModal(true)}
                >
                  <Text style={{ color: "#fff", fontWeight: "700" }}>
                    + Add
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Filter Bar */}
            <View style={{ marginBottom: 14 }}>
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "800",
                  color: colors.textMuted,
                  marginBottom: 4,
                  textTransform: "uppercase",
                }}
              >
                Filter Expenses:
              </Text>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <View
                  style={{
                    flex: 1,
                    backgroundColor: colors.surfaceElevated,
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: colors.border,
                    overflow: "hidden",
                  }}
                >
                  <Picker
                    selectedValue={filterBatchId}
                    onValueChange={(val) => setFilterBatchId(val)}
                    style={{ color: colors.textMain }}
                    dropdownIconColor={colors.textMain}
                  >
                    <Picker.Item label="All Flocks" value="all" />
                    {batches.map((b) => (
                      <Picker.Item key={b._id} label={b.name} value={b._id} />
                    ))}
                  </Picker>
                </View>

                <View
                  style={{
                    flex: 1,
                    backgroundColor: colors.surfaceElevated,
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: colors.border,
                    overflow: "hidden",
                  }}
                >
                  <Picker
                    selectedValue={filterCategory}
                    onValueChange={(val) => setFilterCategory(val)}
                    style={{ color: colors.textMain }}
                    dropdownIconColor={colors.textMain}
                  >
                    <Picker.Item label="All Categories" value="all" />
                    <Picker.Item label="🌾 All Feed Expenses" value="feed" />
                    {feedCategories.map((fc) => (
                      <Picker.Item
                        key={fc._id}
                        label={`🌾 Feed: ${fc.name}`}
                        value={`feed_cat_${fc._id}`}
                      />
                    ))}
                    {OTHER_CATEGORIES.map((c) => (
                      <Picker.Item key={c} label={c.toUpperCase()} value={c} />
                    ))}
                  </Picker>
                </View>
              </View>
            </View>

            {/* BATCH FEED CONSUMPTION SUMMARY CARDS */}
            <View
              style={{
                marginBottom: 16,
                padding: 12,
                backgroundColor: "rgba(217, 164, 65, 0.08)",
                borderRadius: 10,
                borderWidth: 1,
                borderColor: "rgba(217, 164, 65, 0.3)",
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 8 }}>
                <Wheat size={14} color={colors.amber} />
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: "800",
                    color: colors.amber,
                  }}
                >
                  Flock Feed Consumption:
                </Text>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
              >
                {(filterBatchId === "all"
                  ? batches
                  : batches.filter((b) => b._id === filterBatchId)
                ).map((b) => {
                  const bLogs = dailyLogs.filter(
                    (l) =>
                      String(l.batchId?._id || l.batchId) === String(b._id),
                  );
                  const totalFeedKg = bLogs.reduce(
                    (acc, l) => acc + (Number(l.feedGivenKg) || 0),
                    0,
                  );
                  const totalFeedBags = Number((totalFeedKg / 50).toFixed(1));
                  const consumedFeedCost = Math.round(totalFeedKg * avgFeedCostPerKg);
                  const bFeedExpenses = expenses
                    .filter(
                      (e) =>
                        String(e.batchId?._id || e.batchId) === String(b._id) &&
                        (e.category === "feed" || e.expenseType === "feed"),
                    )
                    .reduce((acc, e) => acc + (Number(e.amount) || 0), 0);

                  return (
                    <View
                      key={b._id}
                      style={{
                        padding: 10,
                        backgroundColor: colors.surfaceElevated,
                        borderRadius: 8,
                        borderWidth: 1,
                        borderColor: colors.border,
                        minWidth: 180,
                      }}
                    >
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                        <Bird size={14} color={colors.textMain} />
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: "800",
                            color: colors.textMain,
                          }}
                        >
                          {b.name}
                        </Text>
                      </View>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 }}>
                        <Wheat size={14} color={colors.amber} />
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: "800",
                            color: colors.amber,
                          }}
                        >
                          {totalFeedKg.toLocaleString()} kg{" "}
                          <Text style={{ fontSize: 10, color: colors.textMuted }}>
                            ({totalFeedBags} bags)
                          </Text>
                        </Text>
                      </View>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 }}>
                        <Zap size={14} color={colors.brand} />
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: "900",
                            color: colors.brand,
                          }}
                        >
                          Cost: ৳{consumedFeedCost.toLocaleString()}
                        </Text>
                      </View>
                      <Text
                        style={{
                          fontSize: 10,
                          color: colors.textMuted,
                          marginTop: 1,
                        }}
                      >
                        Purchased: ৳{bFeedExpenses.toLocaleString()}
                      </Text>
                    </View>
                  );
                })}
              </ScrollView>
            </View>

            {/* EXPENSE LIST */}
            {filteredList.length === 0 ? (
              <View style={[common.card, { alignItems: "center", paddingVertical: 32 }]}>
                <Text style={{ color: colors.textMuted, fontSize: 14 }}>
                  No matching expenses found.
                </Text>
              </View>
            ) : (
              filteredList.map((exp) => {
                const bObj = batches.find(
                  (b) =>
                    b._id === exp.batchId ||
                    b._id === (exp.batchId as any)?._id,
                );
                const isFeedIntake = exp.category === "feed_consumption";
                const isFeedExpense = exp.category === "feed" || exp.expenseType === "feed";
                const feedCatName =
                  typeof exp.feedCategoryId === "object"
                    ? exp.feedCategoryId?.name
                    : feedCategories.find((fc) => fc._id === exp.feedCategoryId)?.name;

                return (
                  <View key={exp._id} style={[common.card]}>
                    <View style={common.row}>
                      <View
                        style={[
                          s.catBadge,
                          {
                            backgroundColor: isFeedIntake
                              ? "rgba(217,164,65,0.2)"
                              : isFeedExpense
                              ? "rgba(217,164,65,0.25)"
                              : `${categoryColor[exp.category] || colors.blue}20`,
                          },
                        ]}
                      >
                        <Text
                          style={{
                            color: isFeedIntake || isFeedExpense
                              ? colors.amber
                              : categoryColor[exp.category] || colors.blue,
                            fontSize: 10,
                            fontWeight: "800",
                            textTransform: "uppercase",
                          }}
                        >
                          {isFeedIntake
                            ? "FEED CONSUMED"
                            : isFeedExpense
                            ? `FEED: ${feedCatName || "FEED"}`
                            : exp.category}
                        </Text>
                      </View>
                      <Text
                        style={{
                          color: colors.brand,
                          fontSize: 17,
                          fontWeight: "800",
                        }}
                      >
                        ৳{Number(exp.amount || 0).toLocaleString()}
                      </Text>
                    </View>

                    <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 6 }}>
                      <Bird size={12} color={colors.blue} />
                      <Text
                        style={{
                          color: colors.blue,
                          fontSize: 12,
                          fontWeight: "800",
                        }}
                      >
                        Flock: {bObj ? bObj.name : "All Flocks / General"}
                      </Text>
                    </View>

                    {/* Feed purchase details */}
                    {isFeedExpense && !isFeedIntake && (
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 }}>
                        <Package size={12} color={colors.amber} />
                        <Text style={{ fontSize: 12, fontWeight: "700", color: colors.amber }}>
                          {exp.feedBags || (exp.feedKg ? (exp.feedKg / 50).toFixed(1) : 0)} bags ({exp.feedKg || 0} kg)
                          {exp.costPerBag ? ` @ ৳${exp.costPerBag}/bag` : ""}
                        </Text>
                      </View>
                    )}

                    {exp.workerId && (
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 }}>
                        <User size={11} color={colors.textMuted} />
                        <Text
                          style={{
                            color: colors.textMuted,
                            fontSize: 11,
                            fontWeight: "700",
                          }}
                        >
                          Worker:{" "}
                          {typeof exp.workerId === "object"
                            ? exp.workerId.name
                            : teamWorkers.find((w) => w._id === exp.workerId)?.name ||
                              "Assigned Staff"}
                        </Text>
                      </View>
                    )}

                    <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 }}>
                      <Calendar size={11} color={colors.textMuted} />
                      <Text style={{ fontSize: 11, color: colors.textMuted }}>{formatDate(exp.date)}</Text>
                    </View>

                    {exp.note ? (
                      <Text
                        style={{
                          color: colors.textMain,
                          fontSize: 12,
                          marginTop: 4,
                          fontStyle: "italic",
                        }}
                      >
                        {exp.note}
                      </Text>
                    ) : null}

                    {canManage && !isFeedIntake && (
                      <View
                        style={{
                          flexDirection: "row",
                          justifyContent: "flex-end",
                          gap: 12,
                          marginTop: 8,
                          paddingTop: 8,
                          borderTopWidth: 1,
                          borderTopColor: colors.border,
                        }}
                      >
                        <TouchableOpacity
                          style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
                          onPress={() => openEditModal(exp)}
                        >
                          <Pencil size={13} color={colors.brand} />
                          <Text style={{ color: colors.brand, fontSize: 12, fontWeight: "700" }}>
                            Edit
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
                          onPress={() => handleDeleteExpense(exp._id)}
                        >
                          <Trash2 size={13} color={colors.rose} />
                          <Text style={{ color: colors.rose, fontSize: 12, fontWeight: "700" }}>
                            Delete
                          </Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                );
              })
            )}
          </>
        ) : (
          /* HEALTH TAB */
          <>
            <View style={[common.row, { marginBottom: 12 }]}>
              <View>
                <Text style={common.sectionTitle}>Medical & Health Interventions</Text>
                <Text style={common.sectionSubtitle}>
                  {health.length} records logged
                </Text>
              </View>
              {canManage && (
                <TouchableOpacity
                  style={s.addBtn}
                  onPress={() => setHealthModal(true)}
                >
                  <Text style={{ color: "#fff", fontWeight: "700" }}>+ Add</Text>
                </TouchableOpacity>
              )}
            </View>

            {health.length === 0 ? (
              <View style={[common.card, { alignItems: "center", paddingVertical: 32 }]}>
                <Text style={{ color: colors.textMuted, fontSize: 14 }}>
                  No health records added yet.
                </Text>
              </View>
            ) : (
              health.map((hr) => {
                const bObj = batches.find((b) => b._id === hr.batchId);
                return (
                  <View key={hr._id} style={common.card}>
                    <View style={common.row}>
                      <View
                        style={[
                          s.catBadge,
                          {
                            backgroundColor:
                              hr.type === "vaccination"
                                ? "rgba(16,185,129,0.2)"
                                : "rgba(59,130,246,0.2)",
                          },
                        ]}
                      >
                        <Text
                          style={{
                            color:
                              hr.type === "vaccination"
                                ? colors.brand
                                : colors.blue,
                            fontSize: 10,
                            fontWeight: "800",
                            textTransform: "uppercase",
                          }}
                        >
                          {hr.type}
                        </Text>
                      </View>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                        <Calendar size={11} color={colors.textMuted} />
                        <Text style={{ fontSize: 11, color: colors.textMuted }}>{formatDate(hr.date)}</Text>
                      </View>
                    </View>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 6 }}>
                      <Bird size={12} color={colors.textMuted} />
                      <Text style={{ color: colors.textMuted, fontSize: 11, fontWeight: "700" }}>
                        Flock: {bObj ? bObj.name : "—"}
                      </Text>
                    </View>
                    <Text style={{ color: colors.textMain, fontWeight: "600", marginTop: 6 }}>
                      {hr.description}
                    </Text>
                    {hr.medicineUsed && (
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 }}>
                        <Pill size={12} color={colors.blue} />
                        <Text style={{ color: colors.blue, fontSize: 12 }}>
                          {hr.medicineUsed}
                        </Text>
                      </View>
                    )}
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 }}>
                      <Stethoscope size={12} color={colors.textMuted} />
                      <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                        {hr.performedBy}
                      </Text>
                    </View>
                  </View>
                );
              })
            )}
          </>
        )}
      </ScrollView>

      {/* EXPENSE ENTRY MODAL (DIVIDED INTO FEED VS OTHER) */}
      <BaseModal visible={expModal} animationType="slide" transparent>
        <View style={s.modalOverlay}>
          <ScrollView
            style={s.modalCard}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets={true}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                {expenseFlow === "feed" ? (
                  <Wheat size={20} color={colors.amber} />
                ) : (
                  <CircleDollarSign size={20} color={colors.brand} />
                )}
                <Text style={{ color: colors.textMain, fontSize: 18, fontWeight: "800" }}>
                  {expenseFlow === "feed" ? "Record Feed Expense" : "Record Other Farm Expense"}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setExpModal(false)}>
                <X size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            {/* Segmented Switcher for Feed vs Other */}
            <View style={s.flowSwitcher}>
              <TouchableOpacity
                style={[s.flowBtn, expenseFlow === "feed" && s.flowBtnActiveFeed]}
                onPress={() => setExpenseFlow("feed")}
              >
                <Wheat size={14} color={expenseFlow === "feed" ? "#fff" : colors.textMuted} />
                <Text style={[s.flowBtnText, expenseFlow === "feed" && s.flowBtnTextActive]}>
                  Feed Expense
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.flowBtn, expenseFlow === "other" && s.flowBtnActiveOther]}
                onPress={() => setExpenseFlow("other")}
              >
                <CircleDollarSign size={14} color={expenseFlow === "other" ? "#fff" : colors.textMuted} />
                <Text style={[s.flowBtnText, expenseFlow === "other" && s.flowBtnTextActive]}>
                  Other Expenses
                </Text>
              </TouchableOpacity>
            </View>

            {/* FLOW 1: FEED EXPENSE ENTRY */}
            {expenseFlow === "feed" ? (
              <View>
                <Text style={common.label}>Select Feed Type / Category *</Text>
                {feedCategories.length === 0 ? (
                  <View style={{ padding: 12, backgroundColor: "rgba(217,164,65,0.15)", borderRadius: 8, marginBottom: 12 }}>
                    <Text style={{ color: colors.amber, fontSize: 12, fontWeight: "700" }}>
                      No feed categories found. Please configure feed categories on the Dashboard first.
                    </Text>
                  </View>
                ) : (
                  <View style={[s.pickerWrapper, { borderColor: colors.amber }]}>
                    <Picker
                      selectedValue={selectedFeedCategoryId}
                      onValueChange={(val) => setSelectedFeedCategoryId(val)}
                      dropdownIconColor={colors.amber}
                      style={s.pickerStyle}
                    >
                      {feedCategories.map((fc) => (
                        <Picker.Item key={fc._id} label={fc.name} value={fc._id} />
                      ))}
                    </Picker>
                  </View>
                )}

                <View style={{ flexDirection: "row", gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={common.label}>Number of Bags (50kg) *</Text>
                    <TextInput
                      style={common.input}
                      keyboardType="numeric"
                      placeholder="10"
                      placeholderTextColor={colors.textMuted}
                      value={stockBags}
                      onChangeText={setStockBags}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={common.label}>Price per Bag (৳) *</Text>
                    <TextInput
                      style={common.input}
                      keyboardType="numeric"
                      placeholder="2500"
                      placeholderTextColor={colors.textMuted}
                      value={bagPrice}
                      onChangeText={setBagPrice}
                    />
                  </View>
                </View>

                <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 12 }}>
                  <Text style={{ color: colors.secondary, fontWeight: "700", fontSize: 12 }}>
                    Total Weight: {(Number(stockBags || 0) * 50).toLocaleString()} kg
                  </Text>
                  <Text style={{ color: colors.brand, fontWeight: "800", fontSize: 13 }}>
                    Calculated: ৳{(Number(stockBags || 0) * Number(bagPrice || 0)).toLocaleString()}
                  </Text>
                </View>

                <Text style={common.label}>Total Amount Paid (৳) *</Text>
                <TextInput
                  style={common.input}
                  keyboardType="numeric"
                  placeholder="e.g. 25000"
                  placeholderTextColor={colors.textMuted}
                  value={expAmount}
                  onChangeText={setExpAmount}
                />
              </View>
            ) : (
              /* FLOW 2: OTHER EXPENSES ENTRY */
              <View>
                <Text style={common.label}>Expense Category *</Text>
                <View style={s.pickerWrapper}>
                  <Picker
                    selectedValue={expCategory}
                    onValueChange={(val) => setExpCategory(val)}
                    dropdownIconColor={colors.textMain}
                    style={s.pickerStyle}
                  >
                    <Picker.Item label="Medicine (ঔষধ / ভ্যাকসিন)" value="medicine" />
                    <Picker.Item label="Labor (শ্রমিক মজুরি)" value="labor" />
                    <Picker.Item label="Utility (বিদ্যুৎ / পানি)" value="utility" />
                    <Picker.Item label="Equipment (যন্ত্রপাতি)" value="equipment" />
                    <Picker.Item label="Other (অন্যান্য)" value="other" />
                  </Picker>
                </View>

                <Text style={common.label}>Select Flock / Batch *</Text>
                <View style={s.pickerWrapper}>
                  <Picker
                    selectedValue={expBatchId}
                    onValueChange={(val) => setExpBatchId(val)}
                    dropdownIconColor={colors.textMain}
                    style={s.pickerStyle}
                  >
                    {batches.map((b) => (
                      <Picker.Item key={b._id} label={`${b.name} (${b.breed})`} value={b._id} />
                    ))}
                  </Picker>
                </View>

                {expCategory === "labor" && (
                  <View>
                    <Text style={[common.label, { color: colors.blue }]}>
                      Select Assigned Worker / Laborer *
                    </Text>
                    {(() => {
                      const selectedBatch = batches.find((b) => b._id === expBatchId);
                      const batchWorkerIds = (selectedBatch?.assignedWorkerIds || []).map(
                        (id: any) => String(id?._id || id),
                      );
                      const assignedWorkers = teamWorkers.filter((w) =>
                        batchWorkerIds.includes(String(w._id)),
                      );
                      return assignedWorkers.length > 0 ? (
                        <View style={[s.pickerWrapper, { borderColor: colors.blue }]}>
                          <Picker
                            selectedValue={expWorkerId}
                            onValueChange={(val) => setExpWorkerId(val)}
                            dropdownIconColor={colors.blue}
                            style={s.pickerStyle}
                          >
                            {assignedWorkers.map((w) => (
                              <Picker.Item key={w._id} label={`${w.name}`} value={w._id} />
                            ))}
                          </Picker>
                        </View>
                      ) : (
                        <View
                          style={{
                            padding: 10,
                            backgroundColor: "rgba(239,68,68,0.15)",
                            borderRadius: 8,
                            marginBottom: 14,
                          }}
                        >
                          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                            <AlertTriangle size={16} color={colors.rose} />
                            <Text style={{ color: colors.rose, fontSize: 13, fontWeight: "700", flex: 1 }}>
                              No workers assigned to this batch. Please assign a worker first.
                            </Text>
                          </View>
                        </View>
                      );
                    })()}
                  </View>
                )}

                <Text style={common.label}>Amount (BDT ৳) *</Text>
                <TextInput
                  style={common.input}
                  keyboardType="numeric"
                  placeholder="5000"
                  placeholderTextColor={colors.textMuted}
                  value={expAmount}
                  onChangeText={setExpAmount}
                />
              </View>
            )}

            <DatePickerInput
              label="Purchase / Expense Date *"
              value={expDate}
              onChange={setExpDate}
              style={{ marginBottom: 14 }}
            />

            <Text style={common.label}>Notes / Supplier / Vendor</Text>
            <TextInput
              style={common.input}
              placeholder="Receipt or vendor details..."
              placeholderTextColor={colors.textMuted}
              value={expNote}
              onChangeText={setExpNote}
            />

            <View style={{ flexDirection: "row", gap: 10, marginTop: 10, marginBottom: 40 }}>
              <TouchableOpacity
                style={[common.btnSecondary, { flex: 1 }]}
                onPress={() => setExpModal(false)}
              >
                <Text style={common.btnSecondaryText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[common.btn, { flex: 1 }]}
                onPress={handleCreateExpense}
                disabled={expSubmitting}
              >
                {expSubmitting ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={common.btnText}>Save Expense</Text>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </BaseModal>

      {/* HEALTH MODAL */}
      <BaseModal visible={healthModal} animationType="slide" transparent>
        <View style={s.modalOverlay}>
          <ScrollView
            style={s.modalCard}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets={true}
          >
            <Text style={{ color: colors.textMain, fontSize: 18, fontWeight: "800", marginBottom: 16 }}>
              Add Health Record
            </Text>

            <Text style={common.label}>Select Flock / Batch *</Text>
            <View style={s.pickerWrapper}>
              <Picker
                selectedValue={healthBatchId}
                onValueChange={(val) => setHealthBatchId(val)}
                dropdownIconColor={colors.textMain}
                style={s.pickerStyle}
              >
                {batches.map((b) => (
                  <Picker.Item key={b._id} label={`${b.name} (${b.breed})`} value={b._id} />
                ))}
              </Picker>
            </View>

            <DatePickerInput
              label="Record Date *"
              value={healthDate}
              onChange={setHealthDate}
              style={{ marginBottom: 14 }}
            />

            <Text style={common.label}>Health Record Type *</Text>
            <View style={s.pickerWrapper}>
              <Picker
                selectedValue={healthType}
                onValueChange={(val) => setHealthType(val)}
                dropdownIconColor={colors.textMain}
                style={s.pickerStyle}
              >
                <Picker.Item label="Vaccination (টিকা)" value="vaccination" />
                <Picker.Item label="Checkup (চিকিৎসা পরীক্ষা)" value="checkup" />
                <Picker.Item label="Injection (ইনজেকশন)" value="injection" />
                <Picker.Item label="Treatment (চিকিৎসা)" value="treatment" />
              </Picker>
            </View>

            <Text style={common.label}>Description *</Text>
            <TextInput
              style={common.input}
              placeholder="e.g. Gumboro Vaccine 1st Dose"
              placeholderTextColor={colors.textMuted}
              value={healthDesc}
              onChangeText={setHealthDesc}
            />

            <Text style={common.label}>Medicine Used</Text>
            <TextInput
              style={common.input}
              placeholder="Vaccine/Medicine Name"
              placeholderTextColor={colors.textMuted}
              value={healthMedicine}
              onChangeText={setHealthMedicine}
            />

            <Text style={common.label}>Performed By (Vet/Staff) *</Text>
            <TextInput
              style={common.input}
              placeholder="Dr. Rahat / Staff Name"
              placeholderTextColor={colors.textMuted}
              value={healthVet}
              onChangeText={setHealthVet}
            />

            <View style={{ flexDirection: "row", gap: 10, marginTop: 10, marginBottom: 40 }}>
              <TouchableOpacity
                style={[common.btnSecondary, { flex: 1 }]}
                onPress={() => setHealthModal(false)}
              >
                <Text style={common.btnSecondaryText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[common.btn, { flex: 1 }]}
                onPress={handleCreateHealth}
                disabled={healthSubmitting}
              >
                {healthSubmitting ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={common.btnText}>Save</Text>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </BaseModal>

      {/* EDIT EXPENSE MODAL */}
      <BaseModal visible={editExpModal} animationType="slide" transparent>
        <View style={s.modalOverlay}>
          <ScrollView
            style={s.modalCard}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets={true}
          >
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 12,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Pencil size={18} color={colors.textMain} />
                <Text style={{ fontSize: 16, fontWeight: "600", color: colors.textMain }}>
                  Edit Expense Record
                </Text>
              </View>
              <TouchableOpacity onPress={() => setEditExpModal(false)} style={{ padding: 4 }}>
                <X size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            {expenseFlow === "feed" ? (
              <View>
                <Text style={common.label}>Feed Category / Type *</Text>
                <View style={[s.pickerWrapper, { borderColor: colors.amber }]}>
                  <Picker
                    selectedValue={selectedFeedCategoryId}
                    onValueChange={(val) => setSelectedFeedCategoryId(val)}
                    dropdownIconColor={colors.amber}
                    style={s.pickerStyle}
                  >
                    {feedCategories.map((fc) => (
                      <Picker.Item key={fc._id} label={fc.name} value={fc._id} />
                    ))}
                  </Picker>
                </View>

                <View style={{ flexDirection: "row", gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={common.label}>Bags (50kg)</Text>
                    <TextInput
                      style={common.input}
                      keyboardType="numeric"
                      value={stockBags}
                      onChangeText={setStockBags}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={common.label}>Price/Bag (৳)</Text>
                    <TextInput
                      style={common.input}
                      keyboardType="numeric"
                      value={bagPrice}
                      onChangeText={setBagPrice}
                    />
                  </View>
                </View>
              </View>
            ) : (
              <View>
                <Text style={common.label}>Category</Text>
                <View style={s.pickerWrapper}>
                  <Picker
                    selectedValue={expCategory}
                    onValueChange={(val) => setExpCategory(val)}
                    dropdownIconColor={colors.textMain}
                    style={s.pickerStyle}
                  >
                    {OTHER_CATEGORIES.map((c) => (
                      <Picker.Item key={c} label={c.toUpperCase()} value={c} />
                    ))}
                  </Picker>
                </View>
              </View>
            )}

            {expenseFlow !== "feed" && (
              <>
                <Text style={common.label}>Target Flock / Batch</Text>
                <View style={s.pickerWrapper}>
                  <Picker
                    selectedValue={expBatchId}
                    onValueChange={(val) => setExpBatchId(val)}
                    dropdownIconColor={colors.textMain}
                    style={s.pickerStyle}
                  >
                    <Picker.Item label="All Flocks / General" value="" />
                    {batches.map((b) => (
                      <Picker.Item key={b._id} label={b.name} value={b._id} />
                    ))}
                  </Picker>
                </View>
              </>
            )}

            <Text style={common.label}>Amount (৳) *</Text>
            <TextInput
              style={common.input}
              keyboardType="numeric"
              value={expAmount}
              onChangeText={setExpAmount}
            />

            <DatePickerInput
              label="Date *"
              value={expDate}
              onChange={setExpDate}
            />

            <Text style={common.label}>Notes</Text>
            <TextInput
              style={common.input}
              value={expNote}
              onChangeText={setExpNote}
            />

            <View style={{ flexDirection: "row", gap: 10, marginTop: 16, marginBottom: 30 }}>
              <TouchableOpacity
                style={[common.btnSecondary, { flex: 1 }]}
                onPress={() => setEditExpModal(false)}
              >
                <Text style={common.btnSecondaryText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[common.btn, { flex: 1 }]}
                onPress={handleUpdateExpense}
                disabled={expSubmitting}
              >
                {expSubmitting ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={common.btnText}>Save Changes</Text>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </BaseModal>
    </View>
  );
};

const s = StyleSheet.create({
  tabBar: { flexDirection: "row", backgroundColor: colors.surface, padding: 4 },
  tab: { flex: 1, paddingVertical: 12, alignItems: "center" },
  tabActive: { borderBottomWidth: 2, borderBottomColor: colors.brand },
  tabText: { color: colors.textMuted, fontWeight: "600", fontSize: 13 },
  tabTextActive: { color: colors.brand },
  addBtn: {
    backgroundColor: colors.brand,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  catBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.75)",
    justifyContent: "flex-end",
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: "85%",
  },
  pickerWrapper: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.surfaceElevated,
    marginBottom: 14,
    justifyContent: "center",
    overflow: "hidden",
  },
  pickerStyle: {
    color: colors.textMain,
    height: 50,
  },
  flowSwitcher: {
    flexDirection: "row",
    backgroundColor: colors.surfaceElevated,
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  flowBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 8,
  },
  flowBtnActiveFeed: {
    backgroundColor: colors.amber,
  },
  flowBtnActiveOther: {
    backgroundColor: colors.brand,
  },
  flowBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.textMuted,
  },
  flowBtnTextActive: {
    color: "#fff",
  },
});
