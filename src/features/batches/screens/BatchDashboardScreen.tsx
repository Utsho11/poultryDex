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
  Alert,
} from "react-native";
import { useAuth } from '@features/auth';
import { apiFetch, showAlert } from '@core';
import { colors, common, STATUS_BAR_PADDING } from '@core/theme';
import { formatEggCount, cratesAndLooseToTotal, formatDate } from '@core/utils';
import { BaseModal } from '@core/components';
import { DailyLogModal } from '@features/daily-logs';
import { RecordSaleModal } from '@features/sales';
import {
  Zap,
  Tag,
  Calendar,
  Egg,
  Wheat,
  Skull,
  TrendingUp,
  CircleDollarSign,
  Bird,
  Package,
  X,
  Plus,
  MapPin,
  Droplets,
  HardHat,
  Settings,
  ClipboardList,
  ArrowLeft,
  Pencil,
  Trash2,
  HeartCrack,
} from "lucide-react-native";

type MobileReportTab = 'egg' | 'mortality' | 'expense' | 'sell' | 'income' | 'food';

export const BatchDashboardScreen: React.FC<any> = ({ route, navigation }) => {
  const { token, user, activeFarm } = useAuth();
  const { batchId } = route.params || {};

  const [data, setData] = useState<any>(null);
  const [batches, setBatches] = useState<any[]>([]);
  const [dailyLogs, setDailyLogs] = useState<any[]>([]);
  const [rawLogs, setRawLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Tab & Accordion state
  const [activeTab, setActiveTab] = useState<MobileReportTab>("egg");
  const [expandedDates, setExpandedDates] = useState<Record<string, boolean>>({});

  // Daily Log Modal State for this batch
  const [quickLogOpen, setQuickLogOpen] = useState(false);

  // Record Sale Modal State for this batch
  const [saleModalOpen, setSaleModalOpen] = useState(false);

  // Edit Log State
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<any>(null);
  const [editEggCount, setEditEggCount] = useState("0");
  const [editBrokenEggCount, setEditBrokenEggCount] = useState("0");
  const [editDeadCount, setEditDeadCount] = useState("0");
  const [editFeedKg, setEditFeedKg] = useState("0");
  const [editWaterLiters, setEditWaterLiters] = useState("0");
  const [editSubmitting, setEditSubmitting] = useState(false);

  const isOwner = user?.role === "owner";
  const canManage = user?.role === "owner" || user?.role === "manager";

  const loadData = useCallback(async () => {
    if (!batchId) return;
    try {
      const [dashData, batchesList, reportLogs, raw] = await Promise.all([
        apiFetch(`/reports/batch-dashboard/${batchId}`, {}, token),
        apiFetch("/batches", {}, token),
        apiFetch(`/reports/daily?batchId=${batchId}`, {}, token).catch(() => []),
        apiFetch(`/logs?batchId=${batchId}`, {}, token).catch(() => []),
      ]);
      setData(dashData);
      setBatches(batchesList || []);
      setDailyLogs(reportLogs || []);
      setRawLogs(raw || []);
      if (Array.isArray(reportLogs) && reportLogs.length > 0) {
        setExpandedDates((prev) =>
          Object.keys(prev).length === 0 ? { [reportLogs[0].date]: true } : prev
        );
      }
    } catch (err: any) {
      showAlert("Error", err.message || "Failed to load batch dashboard");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [batchId, token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const getRawLogForDate = (date: string) => {
    return rawLogs.find(
      (l) =>
        l.date === date &&
        (!batchId || String(l.batchId?._id || l.batchId) === String(batchId)),
    );
  };

  const openEditModal = (log: any) => {
    const raw = getRawLogForDate(log.date);
    const logToEdit = raw || log;
    setEditingLog(logToEdit);
    setEditEggCount(String(logToEdit.eggCount || 0));
    setEditBrokenEggCount(String(logToEdit.brokenEggCount || 0));
    setEditDeadCount(String(logToEdit.deadCount || 0));
    setEditFeedKg(String(logToEdit.feedGivenKg || 0));
    setEditWaterLiters(String(logToEdit.waterGivenLiters || 0));
    setEditModalOpen(true);
  };

  const handleUpdateLog = async () => {
    let targetId = editingLog?._id || editingLog?.logId;
    if (!targetId && editingLog?.date) {
      const raw = getRawLogForDate(editingLog.date);
      targetId = raw?._id;
    }

    if (!targetId) {
      showAlert("Error", "Daily log ID not found for editing.");
      return;
    }

    setEditSubmitting(true);
    try {
      await apiFetch(
        `/logs/${targetId}`,
        {
          method: "PUT",
          body: JSON.stringify({
            eggCount: Number(editEggCount),
            brokenEggCount: Number(editBrokenEggCount),
            deadCount: Number(editDeadCount),
            feedGivenKg: Number(editFeedKg),
            waterGivenLiters: Number(editWaterLiters),
          }),
        },
        token,
      );
      showAlert("Success", "Daily log entry updated successfully");
      setEditModalOpen(false);
      loadData();
    } catch (err: any) {
      showAlert("Error", err.message);
    } finally {
      setEditSubmitting(false);
    }
  };

  const handleDeleteLog = async (log: any) => {
    const raw = getRawLogForDate(log.date);
    const targetId = raw?._id || log._id || log.logId;

    if (!targetId) {
      showAlert(
        "Not Found",
        "Could not find individual log entry to delete. Please refresh.",
      );
      return;
    }

    Alert.alert(
      "Confirm Delete",
      "Deleting this daily log will adjust flock mortality stats. Proceed?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete Log",
          style: "destructive",
          onPress: async () => {
            try {
              await apiFetch(`/logs/${targetId}`, { method: "DELETE" }, token);
              showAlert("Success", "Daily log entry deleted");
              loadData();
            } catch (err: any) {
              showAlert("Error", err.message);
            }
          },
        },
      ],
    );
  };

  const toggleAccordion = (dateStr: string) => {
    setExpandedDates((prev) => ({
      ...prev,
      [dateStr]: !prev[dateStr],
    }));
  };

  if (loading || !data) {
    return (
      <View
        style={[
          common.screen,
          { justifyContent: "center", alignItems: "center" },
        ]}
      >
        <ActivityIndicator size="large" color={colors.brand} />
        <Text style={{ color: colors.textMuted, marginTop: 10 }}>
          Loading Dedicated Batch Dashboard...
        </Text>
      </View>
    );
  }

  const { batch, latestLogSection } = data || {};

  const safeBatch = batch || {
    name: "Flock",
    breed: "Standard",
    type: "layer",
    shed: "Main Shed",
    startDate: new Date().toISOString(),
    initialCount: 0,
    currentCount: 0,
    status: "active",
  };

  const latest = latestLogSection || {
    date: "N/A",
    totalEggs: 0,
    brokenEggs: 0,
    layingRate: 0,
    feedKg: 0,
    feedPerBirdGrams: 0,
    waterLiters: 0,
    deadCount: 0,
  };

  const isLayerFarm =
    activeFarm?.animalType === "layer" || safeBatch.type === "layer";

  const ALL_TABS: {
    id: MobileReportTab;
    label: string;
    icon: any;
    color: string;
  }[] = [
    { id: "egg", label: "Egg Yield", icon: Egg, color: colors.secondary },
    { id: "mortality", label: "Mortality", icon: Skull, color: colors.rose },
    {
      id: "expense",
      label: "Expenses",
      icon: CircleDollarSign,
      color: colors.amber,
    },
    { id: "sell", label: "Sales", icon: Tag, color: colors.blue },
    { id: "income", label: "Income", icon: TrendingUp, color: colors.brand },
    {
      id: "food",
      label: "Food & Water",
      icon: Wheat,
      color: colors.secondary,
    },
  ];

  const TABS = isLayerFarm ? ALL_TABS : ALL_TABS.filter((t) => t.id !== "egg");

  return (
    <View style={common.screen}>
      {/* Top Navigation Bar */}
      <View style={s.topHeader}>
        <TouchableOpacity style={s.backBtn} onPress={() => navigation.goBack()}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <ArrowLeft size={16} color={colors.brand} />
            <Text style={[s.backBtnText, { marginLeft: 4 }]}>Back</Text>
          </View>
        </TouchableOpacity>

        <View style={{ flex: 1, marginHorizontal: 10 }}>
          <Text style={s.batchTitle} numberOfLines={1}>
            {safeBatch.name}
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 11 }}>
            {safeBatch.breed}
          </Text>
        </View>

        <TouchableOpacity
          style={s.logHeaderBtn}
          onPress={() => setQuickLogOpen(true)}
        >
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <Zap size={11} color="#fff" style={{ marginRight: 4 }} />
            <Text style={{ color: "#fff", fontWeight: "800", fontSize: 11 }}>
              Log
            </Text>
          </View>
        </TouchableOpacity>

        {isOwner && (
          <TouchableOpacity
            style={[
              s.logHeaderBtn,
              { backgroundColor: colors.blue, marginLeft: 6 },
            ]}
            onPress={() => setSaleModalOpen(true)}
          >
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Tag size={13} color="#fff" style={{ marginRight: 4 }} />
              <Text style={{ color: "#fff", fontWeight: "800", fontSize: 11 }}>
                Sale
              </Text>
            </View>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        contentContainerStyle={common.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.brand}
          />
        }
      >
        {/* Batch Status Banner */}
        <View style={s.statusBanner}>
          <View style={common.row}>
            <View>
              <Text
                style={{
                  color: colors.textMain,
                  fontWeight: "800",
                  fontSize: 16,
                }}
              >
                {safeBatch.name} Dashboard
              </Text>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  marginTop: 2,
                }}
              >
                <Calendar
                  size={13}
                  color={colors.secondary}
                  style={{ marginRight: 4 }}
                />
                <Text
                  style={{
                    color: colors.secondary,
                    fontWeight: "800",
                    fontSize: 13,
                  }}
                >
                  Age: {(safeBatch as any).formattedAge || "N/A"} (Day{" "}
                  {(safeBatch as any).dayNumber || 1})
                </Text>
              </View>
              <Text
                style={{ color: colors.textMuted, fontSize: 11, marginTop: 1 }}
              >
                Started: {formatDate(safeBatch.startDate || new Date())}
                {safeBatch.lastLogDate
                  ? ` • Last Log: ${formatDate(safeBatch.lastLogDate)}`
                  : " • No logs yet"}
              </Text>
            </View>
            <View
              style={[
                s.badge,
                {
                  backgroundColor:
                    safeBatch.status === "active"
                      ? "rgba(74, 124, 89, 0.15)"
                      : "rgba(107, 101, 92, 0.15)",
                },
              ]}
            >
              <Text
                style={{
                  color:
                    safeBatch.status === "active"
                      ? colors.secondary
                      : colors.textMuted,
                  fontWeight: "800",
                  fontSize: 11,
                }}
              >
                {(safeBatch.status || "active") === "active"
                  ? "Active"
                  : "Closed"}
              </Text>
            </View>
          </View>
        </View>

        {/* 📌 LATEST LOG TOP KPI CARDS */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            marginBottom: 8,
            marginTop: 4,
          }}
        >
          <MapPin size={15} color={colors.textMain} style={{ marginRight: 6 }} />
          <Text
            style={{
              fontSize: 15,
              fontWeight: "800",
              color: colors.textMain,
            }}
          >
            Latest Log Summary ({formatDate(latest.date)})
          </Text>
        </View>

        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap: 8,
            marginBottom: 14,
          }}
        >
          <View style={[s.topKpiCard, { borderColor: colors.secondary }]}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: 2,
              }}
            >
              <Egg size={10} color={colors.secondary} style={{ marginRight: 4 }} />
              <Text
                style={[
                  s.topKpiLabel,
                  { color: colors.secondary, marginBottom: 0 },
                ]}
              >
                Total Eggs
              </Text>
            </View>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                marginTop: 2,
              }}
            >
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    s.topKpiVal,
                    {
                      color: colors.secondary,
                      fontSize: 17,
                      fontWeight: "900",
                    },
                  ]}
                >
                  {latest.totalEggs.toLocaleString()}{" "}
                  <Text style={{ fontSize: 11, fontWeight: "700" }}>Eggs</Text>
                </Text>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    marginTop: 2,
                  }}
                >
                  <Package
                    size={10}
                    color={colors.textMuted}
                    style={{ marginRight: 4 }}
                  />
                  <Text
                    style={{
                      fontSize: 10,
                      fontWeight: "700",
                      color: colors.textMuted,
                    }}
                  >
                    {formatEggCount(latest.totalEggs)}
                  </Text>
                </View>
              </View>

              {/* Circular Progress Badge */}
              <View
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  borderWidth: 3,
                  borderColor: colors.secondary,
                  backgroundColor: "rgba(74, 124, 89, 0.12)",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: "900",
                    color: colors.secondary,
                    lineHeight: 12,
                    textAlign: "center",
                  }}
                >
                  {latest.layingRate}%
                </Text>
                <Text
                  style={{
                    fontSize: 8,
                    fontWeight: "700",
                    color: colors.textMuted,
                  }}
                >
                  Laying
                </Text>
              </View>
            </View>
          </View>

          <View style={[s.topKpiCard, { borderColor: colors.amber }]}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: 2,
              }}
            >
              <Wheat size={10} color={colors.amber} style={{ marginRight: 4 }} />
              <Text
                style={[s.topKpiLabel, { color: colors.amber, marginBottom: 0 }]}
              >
                Feed per Bird
              </Text>
            </View>
            <Text style={s.topKpiVal}>{latest.feedPerBirdGrams} g / bird</Text>
            <Text style={[s.topKpiSub, { color: colors.amber }]}>
              {latest.feedKg} kg feed logged
            </Text>
          </View>

          <View style={[s.topKpiCard, { borderColor: colors.blue }]}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: 2,
              }}
            >
              <Droplets
                size={10}
                color={colors.blue}
                style={{ marginRight: 4 }}
              />
              <Text
                style={[s.topKpiLabel, { color: colors.blue, marginBottom: 0 }]}
              >
                Water Intake
              </Text>
            </View>
            <Text style={s.topKpiVal}>{latest.waterLiters} Liters</Text>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginTop: 2,
              }}
            >
              <Droplets
                size={10}
                color={colors.blue}
                style={{ marginRight: 4 }}
              />
              <Text
                style={[
                  s.topKpiSub,
                  { color: colors.blue, fontWeight: "800", marginTop: 0 },
                ]}
              >
                {latest.waterPerBirdMl ||
                  (batch?.currentCount > 0
                    ? (
                        (latest.waterLiters * 1000) /
                        batch.currentCount
                      ).toFixed(1)
                    : 0)}{" "}
                mL / bird
              </Text>
            </View>
          </View>

          <View style={[s.topKpiCard, { borderColor: colors.rose }]}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: 2,
              }}
            >
              <Skull size={10} color={colors.rose} style={{ marginRight: 4 }} />
              <Text
                style={[s.topKpiLabel, { color: colors.rose, marginBottom: 0 }]}
              >
                Mortality
              </Text>
            </View>
            <Text
              style={[
                s.topKpiVal,
                {
                  color: latest.deadCount > 0 ? colors.rose : colors.secondary,
                },
              ]}
            >
              {latest.deadCount} Dead Birds
            </Text>
            <Text
              style={[
                s.topKpiSub,
                {
                  color: latest.deadCount > 0 ? colors.rose : colors.secondary,
                },
              ]}
            >
              {latest.deadCount > 0 ? "Dead reported today" : "Zero mortality"}
            </Text>
          </View>
        </View>

        {/* 📋 DATE-WISE DAILY REPORT SECTION (REPLACES 1st IMAGE SECTION) */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            marginBottom: 8,
            marginTop: 4,
          }}
        >
          <ClipboardList
            size={15}
            color={colors.textMain}
            style={{ marginRight: 6 }}
          />
          <Text
            style={{
              fontSize: 15,
              fontWeight: "800",
              color: colors.textMain,
            }}
          >
            Date-wise Daily Report
          </Text>
        </View>

        {/* Horizontal Tabs Scroll */}
        <View style={s.tabBarContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 6, gap: 6 }}
          >
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              const IconComp = tab.icon;
              return (
                <TouchableOpacity
                  key={tab.id}
                  style={[
                    s.tabChip,
                    isActive && {
                      backgroundColor: tab.color,
                      borderColor: tab.color,
                    },
                  ]}
                  onPress={() => setActiveTab(tab.id)}
                >
                  <IconComp
                    size={14}
                    color={isActive ? "#FFFFFF" : tab.color}
                  />
                  <Text
                    style={[
                      s.tabChipText,
                      isActive && { color: "#FFFFFF", fontWeight: "800" },
                    ]}
                  >
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Date-wise Daily Logs Accordion List */}
        {dailyLogs.length > 0 ? (
          dailyLogs.map((log) => {
            const isExpanded = !!expandedDates[log.date];
            return (
              <View
                key={log.date}
                style={[
                  s.accordionCard,
                  isExpanded && { borderColor: colors.secondary },
                ]}
              >
                {/* Accordion Header Row */}
                <TouchableOpacity
                  style={[
                    s.accordionHeader,
                    isExpanded && { backgroundColor: colors.surfaceElevated },
                  ]}
                  onPress={() => toggleAccordion(log.date)}
                  activeOpacity={0.8}
                >
                  <View style={{ flex: 1 }}>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <Calendar size={13} color={colors.brand} />
                      <Text style={s.dateText}>{formatDate(log.date)}</Text>
                    </View>
                    <View
                      style={{
                        flexDirection: "row",
                        gap: 4,
                        flexWrap: "wrap",
                        marginTop: 3,
                      }}
                    >
                      {log.dayNumber && (
                        <View
                          style={{
                            backgroundColor: "rgba(199, 81, 31, 0.15)",
                            paddingHorizontal: 6,
                            paddingVertical: 2,
                            borderRadius: 4,
                          }}
                        >
                          <Text
                            style={{
                              color: colors.brand,
                              fontSize: 10,
                              fontWeight: "800",
                            }}
                          >
                            Day {log.dayNumber} ({log.formattedAge})
                          </Text>
                        </View>
                      )}
                    </View>

                    {/* Subtext header per tab */}
                    <Text style={s.subText}>
                      {activeTab === "egg" &&
                        `Yield: ${formatEggCount(log.eggCount)} (${log.eggCount} eggs)`}
                      {activeTab === "mortality" &&
                        `Mortality: ${log.deadCount} dead birds`}
                      {activeTab === "expense" &&
                        `Expenses: ৳${(log.totalExpenses || 0).toLocaleString()}`}
                      {activeTab === "sell" &&
                        `Sales Revenue: ৳${(log.totalIncome || 0).toLocaleString()}`}
                      {activeTab === "income" &&
                        `Net Profit: ৳${(log.netProfit || 0).toLocaleString()}`}
                      {activeTab === "food" &&
                        `Feed: ${log.feedGivenKg || 0} kg | Water: ${log.waterGivenLiters || 0} L`}
                    </Text>
                  </View>

                  <View style={{ alignItems: "flex-end", gap: 4 }}>
                    {activeTab === "egg" && (
                      <>
                        {log.rateTrend === "up" && (
                          <View
                            style={[
                              s.rateBadge,
                              {
                                backgroundColor: "rgba(74, 124, 89, 0.15)",
                                borderColor: colors.secondary,
                                borderWidth: 1,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                s.rateBadgeText,
                                { color: colors.secondary },
                              ]}
                            >
                              ▲ {log.eggLayingRate}% (+{log.rateDiff}%)
                            </Text>
                          </View>
                        )}
                        {log.rateTrend === "down" && (
                          <View
                            style={[
                              s.rateBadge,
                              {
                                backgroundColor: "rgba(178, 58, 47, 0.15)",
                                borderColor: colors.rose,
                                borderWidth: 1,
                              },
                            ]}
                          >
                            <Text
                              style={[s.rateBadgeText, { color: colors.rose }]}
                            >
                              ▼ {log.eggLayingRate}% (-{log.rateDiff}%)
                            </Text>
                          </View>
                        )}
                        {log.rateTrend === "stable" && (
                          <View style={s.rateBadge}>
                            <Text style={s.rateBadgeText}>
                              — {log.eggLayingRate}%
                            </Text>
                          </View>
                        )}
                      </>
                    )}
                  </View>
                </TouchableOpacity>

                {isExpanded && (
                  <View style={s.accordionBody}>
                    {activeTab === "egg" && (
                      <>
                        <View style={s.detailBox}>
                          <Text
                            style={[s.boxTitle, { color: colors.secondary }]}
                          >
                            TOTAL EGGS COLLECTED
                          </Text>
                          <Text style={s.boxValue}>
                            {formatEggCount(log.eggCount)}
                          </Text>
                          <Text style={s.boxSub}>
                            {log.eggCount} total eggs collected
                          </Text>
                        </View>
                        <View style={s.detailBox}>
                          <Text style={[s.boxTitle, { color: colors.rose }]}>
                            BROKEN / DAMAGED EGGS
                          </Text>
                          <Text style={[s.boxValue, { color: colors.rose }]}>
                            {log.brokenEggCount} eggs
                          </Text>
                        </View>
                        <View style={s.detailBox}>
                          <Text style={[s.boxTitle, { color: colors.blue }]}>
                            DAILY LAYING RATE %
                          </Text>
                          <Text style={[s.boxValue, { color: colors.blue }]}>
                            {log.eggLayingRate}% Hen-Day Yield
                          </Text>
                        </View>
                      </>
                    )}

                    {activeTab === "mortality" && (
                      <View style={s.detailBox}>
                        <Text style={[s.boxTitle, { color: colors.rose }]}>
                          DAILY MORTALITY / DEAD BIRDS
                        </Text>
                        <Text style={[s.boxValue, { color: colors.rose }]}>
                          {log.deadCount} dead birds
                        </Text>
                        <Text style={s.boxSub}>
                          Reported on {formatDate(log.date)}
                        </Text>
                      </View>
                    )}

                    {activeTab === "expense" && (
                      <>
                        <View style={s.detailBox}>
                          <Text style={[s.boxTitle, { color: colors.amber }]}>
                            TOTAL DAILY EXPENSES
                          </Text>
                          <Text style={[s.boxValue, { color: colors.amber }]}>
                            ৳{(log.totalExpenses || 0).toLocaleString()}
                          </Text>
                        </View>
                        <View style={s.detailBox}>
                          <Text style={[s.boxTitle, { color: colors.blue }]}>
                            COST BREAKDOWN
                          </Text>
                          <Text style={s.boxSubText}>
                            Feed Expense: ৳
                            {(log.feedExpense || 0).toLocaleString()}
                          </Text>
                          <Text style={s.boxSubText}>
                            Medicine Expense: ৳
                            {(log.medicineExpense || 0).toLocaleString()}
                          </Text>
                          <Text style={s.boxSubText}>
                            Labor Expense: ৳
                            {(log.laborExpense || 0).toLocaleString()}
                          </Text>
                          <Text style={s.boxSubText}>
                            Utility Expense: ৳
                            {(log.utilityExpense || 0).toLocaleString()}
                          </Text>
                        </View>
                      </>
                    )}

                    {activeTab === "sell" && (
                      <View style={s.detailBox}>
                        <Text style={[s.boxTitle, { color: colors.blue }]}>
                          DAILY SALES REVENUE
                        </Text>
                        <Text style={[s.boxValue, { color: colors.blue }]}>
                          ৳{(log.totalIncome || 0).toLocaleString()}
                        </Text>
                        <Text style={s.boxSub}>
                          {isLayerFarm
                            ? `Eggs Sold: ${formatEggCount(log.eggsSold)} | `
                            : ""}
                          Chickens Sold: {log.chickensSold} birds
                        </Text>
                      </View>
                    )}

                    {activeTab === "income" && (
                      <>
                        <View style={s.detailBox}>
                          <Text style={[s.boxTitle, { color: colors.blue }]}>
                            DAILY SALES INCOME
                          </Text>
                          <Text style={[s.boxValue, { color: colors.blue }]}>
                            ৳{(log.totalIncome || 0).toLocaleString()}
                          </Text>
                        </View>
                        <View style={s.detailBox}>
                          <Text style={[s.boxTitle, { color: colors.amber }]}>
                            DAILY OPERATIONAL COST
                          </Text>
                          <Text style={[s.boxValue, { color: colors.amber }]}>
                            ৳{(log.totalExpenses || 0).toLocaleString()}
                          </Text>
                        </View>
                        <View style={s.detailBox}>
                          <Text
                            style={[
                              s.boxTitle,
                              {
                                color:
                                  log.netProfit >= 0
                                    ? colors.secondary
                                    : colors.rose,
                              },
                            ]}
                          >
                            DAILY NET PROFIT / LOSS
                          </Text>
                          <Text
                            style={[
                              s.boxValue,
                              {
                                color:
                                  log.netProfit >= 0
                                    ? colors.secondary
                                    : colors.rose,
                              },
                            ]}
                          >
                            ৳{(log.netProfit || 0).toLocaleString()}
                          </Text>
                        </View>
                      </>
                    )}

                    {activeTab === "food" && (
                      <>
                        <View style={s.detailBox}>
                          <Text
                            style={[s.boxTitle, { color: colors.secondary }]}
                          >
                            DAILY FEED GIVEN
                          </Text>
                          <Text style={s.boxValue}>
                            {log.feedGivenKg || 0} kg (
                            {(((log.feedGivenKg || 0) / 50)).toFixed(1)} 50kg
                            bags)
                          </Text>
                        </View>
                        <View style={s.detailBox}>
                          <Text style={[s.boxTitle, { color: colors.blue }]}>
                            DAILY WATER PROVIDED
                          </Text>
                          <Text style={[s.boxValue, { color: colors.blue }]}>
                            {log.waterGivenLiters || 0} Liters
                          </Text>
                        </View>
                      </>
                    )}

                    {/* Edit / Delete Actions (Managers and Owners only) */}
                    {canManage && (
                      <View
                        style={{
                          flexDirection: "row",
                          justifyContent: "flex-end",
                          gap: 20,
                          marginTop: 8,
                          paddingTop: 10,
                          borderTopWidth: 1,
                          borderTopColor: colors.border,
                        }}
                      >
                        <TouchableOpacity
                          onPress={() => openEditModal(log)}
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 4,
                            paddingVertical: 4,
                            paddingHorizontal: 8,
                            backgroundColor: "rgba(61, 107, 140, 0.12)",
                            borderRadius: 6,
                          }}
                        >
                          <Pencil size={12} color={colors.blue} />
                          <Text
                            style={{
                              fontSize: 12,
                              fontWeight: "800",
                              color: colors.blue,
                            }}
                          >
                            Edit Log
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => handleDeleteLog(log)}
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 4,
                            paddingVertical: 4,
                            paddingHorizontal: 8,
                            backgroundColor: "rgba(220, 38, 38, 0.12)",
                            borderRadius: 6,
                          }}
                        >
                          <Trash2 size={12} color="#DC2626" />
                          <Text
                            style={{
                              fontSize: 12,
                              fontWeight: "800",
                              color: "#DC2626",
                            }}
                          >
                            Delete Log
                          </Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                )}
              </View>
            );
          })
        ) : (
          <View style={[common.card, { marginTop: 4 }]}>
            <Text
              style={{
                color: colors.textMuted,
                textAlign: "center",
                marginVertical: 14,
              }}
            >
              No daily logs recorded for this flock yet.
            </Text>
          </View>
        )}
      </ScrollView>

      {/* DAILY LOG MODAL (AUTO-SELECTS THIS BATCH) */}
      <DailyLogModal
        visible={quickLogOpen}
        initialBatchId={batchId}
        onClose={() => setQuickLogOpen(false)}
        onSuccess={loadData}
        batches={batches}
      />

      {/* REUSABLE RECORD SALE MODAL */}
      <RecordSaleModal
        visible={saleModalOpen}
        batchId={batchId}
        onClose={() => setSaleModalOpen(false)}
        onSuccess={loadData}
      />

      {/* EDIT LOG MODAL */}
      <BaseModal visible={editModalOpen} animationType="slide" transparent>
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.6)",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 14,
              padding: 16,
              maxHeight: "85%",
            }}
          >
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 12,
              }}
            >
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
              >
                <Pencil size={16} color={colors.textMain} />
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "800",
                    color: colors.textMain,
                  }}
                >
                  Edit Daily Log ({formatDate(editingLog?.date)})
                </Text>
              </View>
              <TouchableOpacity onPress={() => setEditModalOpen(false)}>
                <X size={18} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <ScrollView
              keyboardShouldPersistTaps="handled"
              automaticallyAdjustKeyboardInsets={true}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                  marginBottom: 4,
                }}
              >
                <Egg size={14} color={colors.textMain} />
                <Text style={common.label}>Egg Count</Text>
              </View>
              <TextInput
                style={common.input}
                keyboardType="numeric"
                value={editEggCount}
                onChangeText={setEditEggCount}
              />

              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                  marginBottom: 4,
                }}
              >
                <HeartCrack size={14} color={colors.textMain} />
                <Text style={common.label}>Broken Egg Count</Text>
              </View>
              <TextInput
                style={common.input}
                keyboardType="numeric"
                value={editBrokenEggCount}
                onChangeText={setEditBrokenEggCount}
              />

              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                  marginBottom: 4,
                }}
              >
                <Skull size={14} color={colors.textMain} />
                <Text style={common.label}>Dead Birds Count</Text>
              </View>
              <TextInput
                style={common.input}
                keyboardType="numeric"
                value={editDeadCount}
                onChangeText={setEditDeadCount}
              />

              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                  marginBottom: 4,
                }}
              >
                <Wheat size={14} color={colors.textMain} />
                <Text style={common.label}>Feed Given (kg)</Text>
              </View>
              <TextInput
                style={common.input}
                keyboardType="numeric"
                value={editFeedKg}
                onChangeText={setEditFeedKg}
              />

              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                  marginBottom: 4,
                }}
              >
                <Droplets size={14} color={colors.textMain} />
                <Text style={common.label}>Water Given (Liters)</Text>
              </View>
              <TextInput
                style={common.input}
                keyboardType="numeric"
                value={editWaterLiters}
                onChangeText={setEditWaterLiters}
              />

              <View
                style={{
                  flexDirection: "row",
                  gap: 10,
                  marginTop: 16,
                  marginBottom: 20,
                }}
              >
                <TouchableOpacity
                  style={[common.btnSecondary, { flex: 1 }]}
                  onPress={() => setEditModalOpen(false)}
                >
                  <Text style={common.btnSecondaryText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[common.btn, { flex: 1 }]}
                  onPress={handleUpdateLog}
                  disabled={editSubmitting}
                >
                  {editSubmitting ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <Text style={common.btnText}>Save Changes</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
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
    paddingBottom: 10,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  backBtn: {
    backgroundColor: colors.surfaceElevated,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  backBtnText: { color: colors.brand, fontWeight: "800", fontSize: 12 },
  batchTitle: { fontSize: 16, fontWeight: "900", color: colors.textMain },
  logHeaderBtn: {
    backgroundColor: colors.secondary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  statusBanner: {
    backgroundColor: colors.surfaceElevated,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  topKpiCard: {
    width: "48%",
    backgroundColor: colors.surface,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderLeftWidth: 4,
  },
  topKpiLabel: {
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 2,
  },
  topKpiVal: { fontSize: 14, fontWeight: "800", color: colors.textMain },
  topKpiSub: { fontSize: 10, fontWeight: "700", marginTop: 2 },
  tabBarContainer: {
    backgroundColor: colors.surface,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 10,
  },
  tabChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabChipText: { fontSize: 12, fontWeight: "600", color: colors.textMuted },
  accordionCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 10,
    overflow: "hidden",
  },
  accordionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 14,
  },
  dateText: { fontSize: 14, fontWeight: "800", color: colors.textMain },
  subText: { fontSize: 12, color: colors.textMuted, marginTop: 3 },
  rateBadge: {
    backgroundColor: "rgba(74, 124, 89, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  rateBadgeText: { color: colors.secondary, fontWeight: "800", fontSize: 10 },
  accordionBody: {
    padding: 14,
    borderTopWidth: 1,
    borderColor: colors.border,
    gap: 10,
    backgroundColor: colors.surfaceElevated,
  },
  detailBox: {
    backgroundColor: colors.surface,
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  boxTitle: { fontSize: 10, fontWeight: "800", marginBottom: 2 },
  boxValue: { fontSize: 14, fontWeight: "800", color: colors.textMain },
  boxSub: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  boxSubText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.textMain,
    marginTop: 2,
  },
});
