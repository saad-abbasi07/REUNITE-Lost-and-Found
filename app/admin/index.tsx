import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import {
  getClaims,
  toggleClaimComplete,
  updateClaimStatus,
} from "../../services/firebaseService";

type ClaimStatus = "under_review" | "approved" | "rejected" | "fake";

interface Claim {
  id: string;
  matchId: string;
  lostItemName: string;
  foundItemName: string;
  identifyingFeatures: string;
  additionalInfo: string;
  contactEmail: string;
  claimedBy: string;
  status: ClaimStatus;
  isComplete: boolean;
  rejectionReason?: string;
  createdAt: any;
}

const STATUS_OPTIONS: { key: ClaimStatus; label: string; color: string; icon: string }[] = [
  { key: "approved", label: "Approve", color: "#4CAF50", icon: "✅" },
  { key: "rejected", label: "Reject",  color: "#FF5C5C", icon: "❌" },
  { key: "fake",     label: "Fake",    color: "#FF9800", icon: "⚠️" },
];

export default function AdminDashboard() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [activeTab, setActiveTab] = useState<"dashboard" | "claims">("dashboard");

  // Status chooser modal state
  const [statusModalVisible, setStatusModalVisible] = useState(false);
  const [selectedClaim, setSelectedClaim] = useState<Claim | null>(null);
  const [pendingStatus, setPendingStatus] = useState<ClaimStatus | null>(null);
  const [reasonInput, setReasonInput] = useState("");

  useEffect(() => {
    checkAdminAccess();
  }, []);

  useEffect(() => {
    if (activeTab === "claims") loadClaims();
  }, [activeTab]);

  /* ─── Auth ─────────────────────────────────────────────────────── */
  const checkAdminAccess = async () => {
    try {
      const stored = await AsyncStorage.getItem("user");
      if (!stored) {
        Alert.alert("Access Denied", "Please log in first.");
        router.replace("/auth/login");
        return;
      }
      const user = JSON.parse(stored);
      if (user.role !== "admin") {
        Alert.alert("Access Denied", "Admin access required.");
        router.replace("/auth/login");
        return;
      }
      setIsLoading(false);
      loadClaims();
    } catch {
      Alert.alert("Error", "Failed to verify admin access");
      router.replace("/auth/login");
    }
  };

  /* ─── Data ──────────────────────────────────────────────────────── */
  const loadClaims = async () => {
    try {
      const data = await getClaims();
      setClaims(data as Claim[]);
    } catch {
      Alert.alert("Error", "Failed to load claims");
    }
  };

  /* ─── Status chooser ────────────────────────────────────────────── */
  const openStatusModal = (claim: Claim) => {
    setSelectedClaim(claim);
    setPendingStatus(null);
    setReasonInput("");
    setStatusModalVisible(true);
  };

  const handleStatusConfirm = async () => {
    if (!pendingStatus || !selectedClaim) return;
    if ((pendingStatus === "rejected" || pendingStatus === "fake") && !reasonInput.trim()) {
      Alert.alert("Required", "Please provide a reason for Reject or Fake.");
      return;
    }
    try {
      await updateClaimStatus(selectedClaim.id, pendingStatus as any, reasonInput.trim() || undefined);
      setStatusModalVisible(false);
      setSelectedClaim(null);
      loadClaims();
      Alert.alert("Done", `Claim marked as ${pendingStatus}.`);
    } catch {
      Alert.alert("Error", "Failed to update status.");
    }
  };

  /* ─── Complete toggle ───────────────────────────────────────────── */
  const handleCompleteToggle = async (claim: Claim, value: boolean) => {
    try {
      await toggleClaimComplete(claim.id, value);
      loadClaims();
    } catch {
      Alert.alert("Error", "Failed to update completion status.");
    }
  };

  /* ─── Logout ────────────────────────────────────────────────────── */
  const handleLogout = async () => {
    try {
      await AsyncStorage.removeItem("user");
      Alert.alert("Success", "Logged out successfully");
      router.replace("/auth/login");
    } catch {
      Alert.alert("Error", "Logout failed");
    }
  };

  /* ─── Helpers ───────────────────────────────────────────────────── */
  const getStatusColor = (status: string) => {
    switch (status) {
      case "under_review": return "#9C27B0";
      case "approved":     return "#4CAF50";
      case "rejected":     return "#FF5C5C";
      case "fake":         return "#FF9800";
      default:             return "#8892A6";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "under_review": return "Under Review";
      case "approved":     return "Approved";
      case "rejected":     return "Rejected";
      case "fake":         return "Fake";
      default:             return status;
    }
  };

  /* ─── Claim card ────────────────────────────────────────────────── */
  const renderClaimItem = ({ item }: { item: Claim }) => (
    <View style={styles.claimCard}>
      {/* Header row */}
      <View style={styles.claimHeader}>
        <Text style={styles.claimTitle} numberOfLines={1}>
          {item.lostItemName} → {item.foundItemName}
        </Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
          <Text style={styles.statusText}>{getStatusLabel(item.status)}</Text>
        </View>
      </View>

      {/* Details */}
      <View style={styles.claimDetails}>
        <Text style={styles.detailLabel}>Claimed By:</Text>
        <Text style={styles.detailValue}>{item.claimedBy}</Text>

        <Text style={styles.detailLabel}>Contact:</Text>
        <Text style={styles.detailValue}>{item.contactEmail}</Text>

        <Text style={styles.detailLabel}>Identifying Features:</Text>
        <Text style={styles.detailValue}>{item.identifyingFeatures}</Text>

        {item.additionalInfo ? (
          <>
            <Text style={styles.detailLabel}>Additional Info:</Text>
            <Text style={styles.detailValue}>{item.additionalInfo}</Text>
          </>
        ) : null}

        {item.rejectionReason ? (
          <>
            <Text style={styles.detailLabel}>Reason:</Text>
            <Text style={[styles.detailValue, { color: "#FF9800" }]}>{item.rejectionReason}</Text>
          </>
        ) : null}
      </View>

      {/* ── Action row ── */}
      <View style={styles.actionRow}>
        {/* Status chooser button */}
        <TouchableOpacity style={styles.changeStatusBtn} onPress={() => openStatusModal(item)}>
          <Text style={styles.changeStatusBtnText}>🔄 Change Status</Text>
        </TouchableOpacity>

        {/* Complete toggle */}
        <View style={styles.completeRow}>
          <Text style={[styles.completeLabel, item.isComplete && { color: "#4CAF50" }]}>
            {item.isComplete ? "✔ Complete" : "Not Complete"}
          </Text>
          <Switch
            value={!!item.isComplete}
            onValueChange={(val) => handleCompleteToggle(item, val)}
            trackColor={{ false: "#1E2D45", true: "#4CAF50" }}
            thumbColor={item.isComplete ? "#fff" : "#8892A6"}
          />
        </View>
      </View>
    </View>
  );

  /* ─── Loading ───────────────────────────────────────────────────── */
  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  /* ─── Dashboard stats ───────────────────────────────────────────── */
  const stats = {
    total:    claims.length,
    pending:  claims.filter(c => c.status === "under_review").length,
    approved: claims.filter(c => c.status === "approved").length,
    rejected: claims.filter(c => c.status === "rejected").length,
    fake:     claims.filter(c => c.status === "fake").length,
    complete: claims.filter(c => c.isComplete).length,
  };

  /* ─── Render ────────────────────────────────────────────────────── */
  return (
    <View style={styles.container}>
      {/* TABS */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === "dashboard" && styles.activeTab]}
          onPress={() => setActiveTab("dashboard")}
        >
          <Text style={[styles.tabText, activeTab === "dashboard" && styles.activeTabText]}>Dashboard</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === "claims" && styles.activeTab]}
          onPress={() => setActiveTab("claims")}
        >
          <Text style={[styles.tabText, activeTab === "claims" && styles.activeTabText]}>
            Claims {stats.pending > 0 ? `(${stats.pending})` : ""}
          </Text>
        </TouchableOpacity>
      </View>

      {/* ── DASHBOARD TAB ── */}
      {activeTab === "dashboard" ? (
        <ScrollView style={styles.content}>
          <Text style={styles.title}>Admin Panel</Text>
          <Text style={styles.subtitle}>REUNITE System Control</Text>

          <View style={styles.row}>
            <View style={styles.card}>
              <Text style={styles.number}>{stats.total}</Text>
              <Text style={styles.label}>Total Claims</Text>
            </View>
            <View style={styles.card}>
              <Text style={[styles.number, { color: "#9C27B0" }]}>{stats.pending}</Text>
              <Text style={styles.label}>Under Review</Text>
            </View>
          </View>

          <View style={styles.row}>
            <View style={styles.card}>
              <Text style={[styles.number, { color: "#4CAF50" }]}>{stats.approved}</Text>
              <Text style={styles.label}>Approved</Text>
            </View>
            <View style={styles.card}>
              <Text style={[styles.number, { color: "#FF5C5C" }]}>{stats.rejected}</Text>
              <Text style={styles.label}>Rejected</Text>
            </View>
          </View>

          <View style={styles.row}>
            <View style={styles.card}>
              <Text style={[styles.number, { color: "#FF9800" }]}>{stats.fake}</Text>
              <Text style={styles.label}>Fake</Text>
            </View>
            <View style={styles.card}>
              <Text style={[styles.number, { color: "#4DA3FF" }]}>{stats.complete}</Text>
              <Text style={styles.label}>Complete</Text>
            </View>
          </View>

          <View style={styles.actionBox}>
            <TouchableOpacity style={styles.button} onPress={() => setActiveTab("claims")}>
              <Text style={styles.buttonText}>🔍 Verify Claims</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.button, { backgroundColor: "#2A1A1A" }]} onPress={handleLogout}>
              <Text style={[styles.buttonText, { color: "#FF5C5C" }]}>🚪 Logout</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      ) : (
        /* ── CLAIMS TAB ── */
        <View style={styles.content}>
          <Text style={styles.title}>Claim Review</Text>
          <FlatList
            data={claims}
            renderItem={renderClaimItem}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.claimsList}
            ListEmptyComponent={() => (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>No claims found</Text>
              </View>
            )}
          />
        </View>
      )}

      {/* ── STATUS CHOOSER MODAL ── */}
      <Modal visible={statusModalVisible} animationType="slide" presentationStyle="pageSheet" transparent={false}>
        <View style={styles.modalContainer}>
          {/* Modal header */}
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setStatusModalVisible(false)}>
              <Text style={styles.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Set Claim Status</Text>
            <TouchableOpacity onPress={handleStatusConfirm}>
              <Text style={[styles.modalSaveText, !pendingStatus && { opacity: 0.3 }]}>Confirm</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalBody}>
            {/* Claim summary */}
            {selectedClaim && (
              <View style={styles.claimSummaryBox}>
                <Text style={styles.claimSummaryTitle}>
                  {selectedClaim.lostItemName} → {selectedClaim.foundItemName}
                </Text>
                <Text style={styles.claimSummaryMeta}>By: {selectedClaim.claimedBy}</Text>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(selectedClaim.status), alignSelf: "flex-start", marginTop: 6 }]}>
                  <Text style={styles.statusText}>Current: {getStatusLabel(selectedClaim.status)}</Text>
                </View>
              </View>
            )}

            {/* Status options */}
            <Text style={styles.sectionLabel}>Choose New Status</Text>
            <View style={styles.statusOptions}>
              {STATUS_OPTIONS.map((opt) => (
                <TouchableOpacity
                  key={opt.key}
                  style={[
                    styles.statusOption,
                    { borderColor: opt.color },
                    pendingStatus === opt.key && { backgroundColor: opt.color },
                  ]}
                  onPress={() => setPendingStatus(opt.key)}
                >
                  <Text style={styles.statusOptionIcon}>{opt.icon}</Text>
                  <Text
                    style={[
                      styles.statusOptionLabel,
                      pendingStatus === opt.key && { color: "#fff", fontWeight: "700" },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Reason input — shown for reject / fake */}
            {(pendingStatus === "rejected" || pendingStatus === "fake") && (
              <View style={styles.reasonBox}>
                <Text style={styles.sectionLabel}>
                  {pendingStatus === "rejected" ? "Rejection Reason *" : "Reason for Fake *"}
                </Text>
                <TextInput
                  style={styles.reasonInput}
                  placeholder="Explain the reason..."
                  placeholderTextColor="#8892A6"
                  multiline
                  numberOfLines={4}
                  value={reasonInput}
                  onChangeText={setReasonInput}
                />
              </View>
            )}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B0F1A",
  },

  // TABS
  tabContainer: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingTop: 44,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#121A2A",
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: "center",
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: "#4DA3FF",
  },
  tabText: {
    color: "#8892A6",
    fontSize: 15,
    fontWeight: "500",
  },
  activeTabText: {
    color: "#4DA3FF",
    fontWeight: "700",
  },

  // CONTENT
  content: { flex: 1 },

  title: {
    fontSize: 26,
    fontWeight: "800",
    color: "#4DA3FF",
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  subtitle: {
    color: "#AAB4C8",
    paddingHorizontal: 20,
    marginBottom: 20,
    fontSize: 13,
  },

  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    marginBottom: 4,
  },
  card: {
    flex: 1,
    backgroundColor: "#121A2A",
    padding: 16,
    margin: 5,
    borderRadius: 14,
    alignItems: "center",
  },
  number: {
    fontSize: 22,
    fontWeight: "800",
    color: "#fff",
  },
  label: {
    color: "#AAB4C8",
    fontSize: 12,
    marginTop: 4,
  },

  actionBox: {
    marginTop: 20,
    backgroundColor: "#121A2A",
    padding: 15,
    borderRadius: 16,
    marginHorizontal: 20,
  },
  button: {
    backgroundColor: "#0F1624",
    padding: 14,
    borderRadius: 12,
    marginTop: 10,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "500",
  },

  // CLAIMS LIST
  claimsList: { padding: 16 },

  claimCard: {
    backgroundColor: "#121A2A",
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#1A2740",
  },
  claimHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  claimTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#fff",
    flex: 1,
    marginRight: 8,
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#fff",
  },

  claimDetails: { marginBottom: 14 },
  detailLabel: {
    fontSize: 11,
    color: "#8892A6",
    marginTop: 8,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  detailValue: {
    fontSize: 14,
    color: "#D0D8E8",
    marginTop: 2,
  },

  // ACTION ROW
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
    borderTopWidth: 1,
    borderTopColor: "#1A2740",
    paddingTop: 12,
    gap: 8,
  },
  changeStatusBtn: {
    flex: 1,
    backgroundColor: "#1A2740",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#4DA3FF44",
  },
  changeStatusBtnText: {
    color: "#4DA3FF",
    fontWeight: "600",
    fontSize: 13,
  },
  completeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  completeLabel: {
    color: "#8892A6",
    fontSize: 12,
    fontWeight: "600",
  },

  // STATUS CHOOSER MODAL
  modalContainer: {
    flex: 1,
    backgroundColor: "#0B0F1A",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 44,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#121A2A",
  },
  modalCancelText: {
    color: "#8892A6",
    fontSize: 16,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#fff",
  },
  modalSaveText: {
    color: "#4DA3FF",
    fontSize: 16,
    fontWeight: "700",
  },
  modalBody: {
    padding: 20,
  },

  claimSummaryBox: {
    backgroundColor: "#121A2A",
    borderRadius: 12,
    padding: 14,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "#1A2740",
  },
  claimSummaryTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#fff",
  },
  claimSummaryMeta: {
    fontSize: 13,
    color: "#AAB4C8",
    marginTop: 4,
  },

  sectionLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: "#AAB4C8",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 12,
  },

  statusOptions: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 28,
  },
  statusOption: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 2,
    backgroundColor: "#121A2A",
  },
  statusOptionIcon: {
    fontSize: 22,
    marginBottom: 6,
  },
  statusOptionLabel: {
    color: "#AAB4C8",
    fontSize: 13,
    fontWeight: "600",
  },

  reasonBox: {
    marginBottom: 30,
  },
  reasonInput: {
    backgroundColor: "#121A2A",
    borderRadius: 10,
    padding: 14,
    fontSize: 15,
    color: "#fff",
    borderWidth: 1,
    borderColor: "#1A2740",
    height: 120,
    textAlignVertical: "top",
  },

  // LOADING / EMPTY
  loadingContainer: {
    flex: 1,
    backgroundColor: "#0B0F1A",
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: { color: "#AAB4C8", fontSize: 16 },

  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },
  emptyText: { color: "#8892A6", fontSize: 16 },
});