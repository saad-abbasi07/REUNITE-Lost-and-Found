import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, FlatList, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { createClaim, createNotification, getFoundItems, getLostItems } from "../../services/firebaseService";

interface MatchItem {
  id: string;
  lostItem: {
    id: string;
    itemName: string;
    category: string;
    description: string;
    location: string;
    dateLost: string;
    reportedBy: string;
  };
  foundItem: {
    id: string;
    itemName: string;
    category: string;
    description: string;
    location: string;
    dateFound: string;
    reportedBy: string;
  };
  matchScore: number;
  status: string;
}

interface ClaimForm {
  itemId: string;
  itemType: string;
  identifyingFeatures: string;
  additionalInfo: string;
  contactInfo: string;
}

export default function Matches() {
  const router = useRouter();
  const [userName, setUserName] = useState("Student");
  const [userId, setUserId] = useState("");
  const [matches, setMatches] = useState<MatchItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("all");
  const [claimModalVisible, setClaimModalVisible] = useState(false);
  const [contactModalVisible, setContactModalVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MatchItem | null>(null);
  const [contactType, setContactType] = useState<"lost" | "found">("lost");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [claimForm, setClaimForm] = useState<ClaimForm>({
    itemId: "",
    itemType: "",
    identifyingFeatures: "",
    additionalInfo: "",
    contactInfo: ""
  });

  useEffect(() => {
    loadUserData();
    loadMatches();
    
    // Add interval for real-time updates
    const interval = setInterval(() => {
      loadMatches();
    }, 5000); // Refresh every 5 seconds

    return () => clearInterval(interval);
  }, []);

  const loadUserData = async () => {
    try {
      const userData = await AsyncStorage.getItem("user");
      if (userData) {
        const user = JSON.parse(userData);
        setUserName(user.name || "Student");
        setUserId(user.uid || "");
      }
    } catch (error) {
      console.log("Error loading user data:", error);
    }
  };

  const loadMatches = async () => {
    try {
      // Fetch real-time data from Firebase
      const lostItems = await getLostItems();
      const foundItems = await getFoundItems();
      
      // Generate smart matches between lost and found items
      const smartMatches = generateSmartMatches(lostItems, foundItems);
      setMatches(smartMatches);
      
    } catch (error) {
      console.log("Error loading matches:", error);
    }
  };

  const generateSmartMatches = (lostItems: any[], foundItems: any[]): MatchItem[] => {
    const matches: MatchItem[] = [];
    
    lostItems.forEach((lostItem: any) => {
      foundItems.forEach((foundItem: any) => {
        const matchScore = calculateMatchScore(lostItem, foundItem);
        if (matchScore > 50) { // Only show matches with 50%+ similarity
          matches.push({
            id: `${lostItem.id}-${foundItem.id}`,
            lostItem: {
              id: lostItem.id,
              itemName: lostItem.itemName,
              category: lostItem.category,
              description: lostItem.description,
              location: lostItem.location,
              dateLost: lostItem.dateLost || new Date().toLocaleDateString(),
              reportedBy: lostItem.reportedBy || "Anonymous"
            },
            foundItem: {
              id: foundItem.id,
              itemName: foundItem.itemName,
              category: foundItem.category,
              description: foundItem.description,
              location: foundItem.location,
              dateFound: foundItem.dateFound || new Date().toLocaleDateString(),
              reportedBy: foundItem.reportedBy || "Anonymous"
            },
            matchScore: matchScore,
            status: lostItem.status === 'matched' ? 'claimed' : 'pending'
          });
        }
      });
    });
    
    // Sort by match score and return all matches
    return matches.sort((a, b) => b.matchScore - a.matchScore);
  };

  const calculateMatchScore = (lostItem: any, foundItem: any): number => {
    let score = 0;
    
    // Category match (40 points)
    if (lostItem.category === foundItem.category) {
      score += 40;
    }
    
    // Location similarity (30 points)
    if (lostItem.location && foundItem.location) {
      const lostLocation = lostItem.location.toLowerCase();
      const foundLocation = foundItem.location.toLowerCase();
      if (lostLocation.includes(foundLocation) || foundLocation.includes(lostLocation)) {
        score += 30;
      } else if (lostLocation.split(' ').some((word: string) => foundLocation.includes(word))) {
        score += 15;
      }
    }
    
    // Description similarity (20 points)
    if (lostItem.description && foundItem.description) {
      const lostDesc = lostItem.description.toLowerCase();
      const foundDesc = foundItem.description.toLowerCase();
      const commonWords = lostDesc.split(' ').filter((word: string) => 
        word.length > 3 && foundDesc.includes(word)
      ).length;
      score += Math.min(commonWords * 5, 20);
    }
    
    // Name similarity (10 points)
    if (lostItem.itemName && foundItem.itemName) {
      const lostName = lostItem.itemName.toLowerCase();
      const foundName = foundItem.itemName.toLowerCase();
      if (lostName === foundName) {
        score += 10;
      } else if (lostName.includes(foundName) || foundName.includes(lostName)) {
        score += 5;
      }
    }
    
    return Math.min(score, 100);
  };

  const filters = [
    { key: "all",      label: "All" },
    { key: "pending",  label: "Pending" },
    { key: "claimed",  label: "Claimed" },
    { key: "approved", label: "Approved" },
    { key: "rejected", label: "Rejected" },
    { key: "fake",     label: "Fake" },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":     return "#FF9800";
      case "claimed":     return "#4CAF50";
      case "approved":    return "#2196F3";
      case "rejected":    return "#FF5C5C";
      case "fake":        return "#FF6F00";
      case "complete":    return "#00BCD4";
      default:            return "#8892A6";
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case "pending":     return "Pending";
      case "claimed":     return "Claimed";
      case "approved":    return "✅ Approved";
      case "rejected":    return "❌ Rejected";
      case "fake":        return "⚠️ Fake";
      case "complete":    return "✔ Complete";
      default:            return status;
    }
  };

  const getMatchScoreColor = (score: number) => {
    if (score >= 90) return "#4CAF50";
    if (score >= 75) return "#4DA3FF";
    return "#FF9800";
  };

  const filteredMatches = matches.filter(match => {
    const matchesSearch = match.lostItem.itemName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         match.foundItem.itemName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = selectedFilter === "all" || match.status === selectedFilter;
    return matchesSearch && matchesFilter;
  });

  const openClaimModal = (item: MatchItem) => {
    setSelectedItem(item);
    setClaimForm({
      itemId: item.id,
      itemType: "lost",
      identifyingFeatures: "",
      additionalInfo: "",
      contactInfo: ""
    });
    setClaimModalVisible(true);
  };

  const openContactModal = (item: MatchItem, type: "lost" | "found") => {
    setSelectedItem(item);
    setContactType(type);
    setContactModalVisible(true);
  };

  const handleClaimSubmit = async () => {
    if (!claimForm.identifyingFeatures.trim()) {
      Alert.alert("Error", "Please describe identifying features");
      return;
    }

    if (!claimForm.contactInfo.trim()) {
      Alert.alert("Error", "Please provide your email for notifications");
      return;
    }

    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      // Store claim request in Firestore
      // NOTE: Do NOT include createdAt here — createClaim() adds it automatically
      const claimData = {
        matchId: selectedItem?.id,
        lostItemId: selectedItem?.lostItem.id,
        foundItemId: selectedItem?.foundItem.id,
        lostItemName: selectedItem?.lostItem.itemName,
        foundItemName: selectedItem?.foundItem.itemName,
        identifyingFeatures: claimForm.identifyingFeatures,
        additionalInfo: claimForm.additionalInfo,
        contactEmail: claimForm.contactInfo,
        claimedBy: userName,
        claimedByUid: userId,
        status: "under_review",
      };

      console.log("Submitting claim with data:", claimData);
      
      await createClaim(claimData);
      console.log("Claim created successfully");

      // Create notification for claim submission
      try {
        await createNotification({
          title: "Claim Submitted",
          message: `Your claim for ${selectedItem?.lostItem.itemName} has been submitted for review.`,
          userId: userId || userName
        });
      } catch (notificationError) {
        console.error("Notification error (non-fatal):", notificationError);
      }

      Alert.alert(
        "✅ Claim Submitted",
        "Your claim request has been submitted and is under review. You'll be notified once it's processed.",
        [
          {
            text: "OK",
            onPress: () => {
              setClaimModalVisible(false);
              setSelectedItem(null);
              setClaimForm({
                itemId: "",
                itemType: "",
                identifyingFeatures: "",
                additionalInfo: "",
                contactInfo: ""
              });
            }
          }
        ]
      );

    } catch (error: any) {
      console.error("Error submitting claim:", error);
      const errorCode = error?.code || "";
      let message = "Failed to submit claim. Please try again.";
      if (errorCode.includes("permission-denied")) {
        message = "Permission denied. Please make sure you are logged in and try again.";
      } else if (errorCode.includes("unavailable") || errorCode.includes("network")) {
        message = "Network error. Please check your internet connection and try again.";
      } else if (error?.message) {
        message = error.message;
      }
      Alert.alert("❌ Submission Failed", message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderMatchItem = ({ item }: { item: MatchItem }) => (
    <View style={styles.matchCard}>
      <View style={styles.matchHeader}>
        <View style={styles.matchScore}>
          <Text style={[styles.scoreText, { color: getMatchScoreColor(item.matchScore) }]}>
            {item.matchScore}% Match
          </Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
          <Text style={styles.statusText}>{getStatusText(item.status)}</Text>
        </View>
      </View>

      <View style={styles.itemsContainer}>
        <View style={styles.itemSection}>
          <View style={styles.itemHeader}>
            <Ionicons name="remove-circle-outline" size={16} color="#FF5C5C" />
            <Text style={styles.itemTypeText}>LOST ITEM</Text>
          </View>
          <Text style={styles.itemName}>{item.lostItem.itemName}</Text>
          <Text style={styles.itemCategory}>{item.lostItem.category}</Text>
          <Text style={styles.itemDescription} numberOfLines={2}>
            {item.lostItem.description}
          </Text>
          <View style={styles.itemDetails}>
            <View style={styles.detailItem}>
              <Ionicons name="location-outline" size={12} color="#8892A6" />
              <Text style={styles.detailText}>{item.lostItem.location}</Text>
            </View>
            <View style={styles.detailItem}>
              <Ionicons name="time-outline" size={12} color="#8892A6" />
              <Text style={styles.detailText}>{item.lostItem.dateLost}</Text>
            </View>
          </View>
        </View>

        <View style={styles.divider}>
          <Ionicons name="arrow-forward" size={20} color="#4DA3FF" />
        </View>

        <View style={styles.itemSection}>
          <View style={styles.itemHeader}>
            <Ionicons name="checkmark-circle-outline" size={16} color="#4CAF50" />
            <Text style={styles.itemTypeText}>FOUND ITEM</Text>
          </View>
          <Text style={styles.itemName}>{item.foundItem.itemName}</Text>
          <Text style={styles.itemCategory}>{item.foundItem.category}</Text>
          <Text style={styles.itemDescription} numberOfLines={2}>
            {item.foundItem.description}
          </Text>
          <View style={styles.itemDetails}>
            <View style={styles.detailItem}>
              <Ionicons name="location-outline" size={12} color="#8892A6" />
              <Text style={styles.detailText}>{item.foundItem.location}</Text>
            </View>
            <View style={styles.detailItem}>
              <Ionicons name="time-outline" size={12} color="#8892A6" />
              <Text style={styles.detailText}>{item.foundItem.dateFound}</Text>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.actionButtons}>
        <TouchableOpacity 
          style={styles.contactButton} 
          onPress={() => openContactModal(item, "lost")}
        >
          <Ionicons name="chatbubble-outline" size={16} color="#fff" />
          <Text style={styles.contactButtonText}>Contact Lost Reporter</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.contactButton} 
          onPress={() => openContactModal(item, "found")}
        >
          <Ionicons name="chatbubble-outline" size={16} color="#fff" />
          <Text style={styles.contactButtonText}>Contact Finder</Text>
        </TouchableOpacity>
      </View>

      {item.status === "pending" && (
        <TouchableOpacity 
          style={styles.claimButton} 
          onPress={() => openClaimModal(item)}
        >
          <Ionicons name="shield-checkmark-outline" size={18} color="#fff" />
          <Text style={styles.claimButtonText}>Claim This Item</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      
      {/* HEADER */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Smart Matches</Text>
          <Text style={styles.subtitle}>AI-powered item identification and claiming</Text>
        </View>
      </View>

      {/* SEARCH BAR */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color="#8892A6" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search matches..."
            placeholderTextColor="#8892A6"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </View>

      {/* FILTER CHIPS */}
      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {filters.map((filter) => (
            <TouchableOpacity
              key={filter.key}
              style={[
                styles.filterChip,
                selectedFilter === filter.key && styles.selectedFilter
              ]}
              onPress={() => setSelectedFilter(filter.key)}
            >
              <Text style={[
                styles.filterText,
                selectedFilter === filter.key && styles.selectedFilterText
              ]}>
                {filter.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* STATS ROW */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{filteredMatches.length}</Text>
          <Text style={styles.statLabel}>Total</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statNumber, { color: "#FF9800" }]}>
            {filteredMatches.filter(m => m.status === 'pending').length}
          </Text>
          <Text style={styles.statLabel}>Pending</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statNumber, { color: "#2196F3" }]}>
            {filteredMatches.filter(m => m.status === 'approved').length}
          </Text>
          <Text style={styles.statLabel}>Approved</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statNumber, { color: "#FF5C5C" }]}>
            {filteredMatches.filter(m => m.status === 'rejected').length}
          </Text>
          <Text style={styles.statLabel}>Rejected</Text>
        </View>
      </View>

      {/* MATCHES LIST */}
      <FlatList
        data={filteredMatches}
        renderItem={renderMatchItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={() => (
          <View style={styles.emptyContainer}>
            <Ionicons name="search-outline" size={48} color="#8892A6" />
            <Text style={styles.emptyText}>No matches found</Text>
            <Text style={styles.emptySubtext}>Try adjusting your search or filters</Text>
          </View>
        )}
      />

      {/* CLAIM MODAL */}
      <Modal
        visible={claimModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setClaimModalVisible(false)}>
              <Ionicons name="close" size={24} color="#8892A6" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Claim Item</Text>
            <View style={styles.placeholder} />
          </View>

          <ScrollView style={styles.modalContent}>
            <Text style={styles.modalSubtitle}>
              Help us verify this is your item by providing identifying details
            </Text>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>What type of item are you claiming?</Text>
              <View style={styles.buttonGroup}>
                <TouchableOpacity
                  style={[
                    styles.optionButton,
                    claimForm.itemType === "lost" && styles.selectedOption
                  ]}
                  onPress={() => setClaimForm(prev => ({ ...prev, itemType: "lost" }))}
                >
                  <Text style={styles.optionText}>Lost Item</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.optionButton,
                    claimForm.itemType === "found" && styles.selectedOption
                  ]}
                  onPress={() => setClaimForm(prev => ({ ...prev, itemType: "found" }))}
                >
                  <Text style={styles.optionText}>Found Item</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Identifying Features *</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Describe unique features that prove this is your item (e.g., specific scratches, engravings, contents, etc.)"
                placeholderTextColor="#8892A6"
                multiline
                numberOfLines={4}
                value={claimForm.identifyingFeatures}
                onChangeText={(value) => setClaimForm(prev => ({ ...prev, identifyingFeatures: value }))}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Additional Information</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Any other details that help identify the item"
                placeholderTextColor="#8892A6"
                multiline
                numberOfLines={3}
                value={claimForm.additionalInfo}
                onChangeText={(value) => setClaimForm(prev => ({ ...prev, additionalInfo: value }))}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Contact Information</Text>
              <TextInput
                style={styles.input}
                placeholder="Your email or phone number"
                placeholderTextColor="#8892A6"
                value={claimForm.contactInfo}
                onChangeText={(value) => setClaimForm(prev => ({ ...prev, contactInfo: value }))}
              />
            </View>
          </ScrollView>

          <View style={styles.modalFooter}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => setClaimModalVisible(false)}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.submitButton, isSubmitting && { opacity: 0.6 }]}
              onPress={handleClaimSubmit}
              disabled={isSubmitting}
            >
              <Text style={styles.submitButtonText}>
                {isSubmitting ? "Submitting..." : "Submit Claim"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* CONTACT MODAL */}
      <Modal
        visible={contactModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setContactModalVisible(false)}>
              <Ionicons name="close" size={24} color="#8892A6" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Contact Information</Text>
            <View style={styles.placeholder} />
          </View>

          <ScrollView style={styles.modalContent}>
            <View style={styles.contactInfoCard}>
              <Ionicons 
                name={contactType === "lost" ? "person-outline" : "person-circle-outline"} 
                size={48} 
                color="#4DA3FF" 
              />
              <Text style={styles.contactName}>
                {contactType === "lost" ? selectedItem?.lostItem.reportedBy : selectedItem?.foundItem.reportedBy}
              </Text>
              <Text style={styles.contactType}>
                {contactType === "lost" ? "Lost Item Reporter" : "Item Finder"}
              </Text>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Item Details</Text>
              <View style={styles.detailBox}>
                <Text style={styles.detailLabel}>Item Name:</Text>
                <Text style={styles.detailValue}>
                  {contactType === "lost" ? selectedItem?.lostItem.itemName : selectedItem?.foundItem.itemName}
                </Text>
              </View>
              <View style={styles.detailBox}>
                <Text style={styles.detailLabel}>Category:</Text>
                <Text style={styles.detailValue}>
                  {contactType === "lost" ? selectedItem?.lostItem.category : selectedItem?.foundItem.category}
                </Text>
              </View>
              <View style={styles.detailBox}>
                <Text style={styles.detailLabel}>Location:</Text>
                <Text style={styles.detailValue}>
                  {contactType === "lost" ? selectedItem?.lostItem.location : selectedItem?.foundItem.location}
                </Text>
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Send a Message</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Write your message here..."
                placeholderTextColor="#8892A6"
                multiline
                numberOfLines={4}
              />
            </View>

            <TouchableOpacity style={styles.sendMessageButton}>
              <Ionicons name="send" size={18} color="#fff" />
              <Text style={styles.sendMessageButtonText}>Send Message</Text>
            </TouchableOpacity>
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

  // HEADER
  header: {
    paddingHorizontal: 20,
    paddingTop: 40,
    paddingBottom: 16,
  },
  greeting: {
    fontSize: 24,
    fontWeight: "800",
    color: "#fff",
  },
  subtitle: {
    fontSize: 14,
    color: "#AAB4C8",
    marginTop: 4,
  },

  // SEARCH
  searchContainer: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#121A2A",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: "#fff",
  },

  // FILTERS
  filterContainer: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  filterChip: {
    backgroundColor: "#121A2A",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
  },
  selectedFilter: {
    backgroundColor: "#4DA3FF",
  },
  filterText: {
    fontSize: 14,
    color: "#AAB4C8",
    fontWeight: "500",
  },
  selectedFilterText: {
    color: "#fff",
  },

  // STATS
  statsRow: {
    flexDirection: "row",
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: "#121A2A",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginHorizontal: 4,
  },
  statNumber: {
    fontSize: 20,
    fontWeight: "800",
    color: "#fff",
  },
  statLabel: {
    fontSize: 12,
    color: "#AAB4C8",
    marginTop: 4,
  },

  // MATCH CARDS
  listContainer: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  matchCard: {
    backgroundColor: "#121A2A",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  matchHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  matchScore: {
    backgroundColor: "#0F1624",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  scoreText: {
    fontSize: 14,
    fontWeight: "700",
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 10,
    fontWeight: "600",
    color: "#fff",
  },

  // ITEM COMPARISON
  itemsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  itemSection: {
    flex: 1,
    backgroundColor: "#0F1624",
    borderRadius: 8,
    padding: 12,
  },
  itemHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  itemTypeText: {
    fontSize: 10,
    fontWeight: "600",
    color: "#8892A6",
    marginLeft: 4,
  },
  itemName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#fff",
    marginBottom: 4,
  },
  itemCategory: {
    fontSize: 12,
    color: "#4DA3FF",
    fontWeight: "500",
    marginBottom: 8,
  },
  itemDescription: {
    fontSize: 12,
    color: "#AAB4C8",
    lineHeight: 16,
    marginBottom: 8,
  },
  itemDetails: {
    gap: 4,
  },
  detailItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  detailText: {
    fontSize: 10,
    color: "#8892A6",
    marginLeft: 4,
  },
  divider: {
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 8,
  },

  // CLAIM BUTTON
  claimButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#4CAF50",
    padding: 12,
    borderRadius: 8,
    marginTop: 12,
  },
  claimButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
    marginLeft: 8,
  },

  // ACTION BUTTONS
  actionButtons: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
  },
  contactButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#4DA3FF",
    padding: 10,
    borderRadius: 8,
  },
  contactButtonText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
    marginLeft: 6,
  },

  // CONTACT MODAL
  contactInfoCard: {
    backgroundColor: "#121A2A",
    borderRadius: 12,
    padding: 24,
    alignItems: "center",
    marginBottom: 24,
  },
  contactName: {
    fontSize: 18,
    fontWeight: "700",
    color: "#fff",
    marginTop: 12,
  },
  contactType: {
    fontSize: 14,
    color: "#8892A6",
    marginTop: 4,
  },
  detailBox: {
    backgroundColor: "#0F1624",
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  detailLabel: {
    fontSize: 12,
    color: "#8892A6",
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 14,
    color: "#fff",
    fontWeight: "500",
  },
  sendMessageButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#4DA3FF",
    padding: 16,
    borderRadius: 8,
    marginTop: 8,
  },
  sendMessageButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 8,
  },

  // EMPTY STATE
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    color: "#AAB4C8",
    marginTop: 12,
  },
  emptySubtext: {
    fontSize: 14,
    color: "#8892A6",
    marginTop: 4,
  },

  // MODAL
  modalContainer: {
    flex: 1,
    backgroundColor: "#0B0F1A",
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 40,
    paddingBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#fff",
  },
  placeholder: {
    width: 40,
  },
  modalContent: {
    flex: 1,
    paddingHorizontal: 20,
  },
  modalSubtitle: {
    fontSize: 14,
    color: "#AAB4C8",
    marginBottom: 24,
    lineHeight: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#fff",
    marginBottom: 8,
  },
  input: {
    backgroundColor: "#121A2A",
    borderRadius: 8,
    padding: 14,
    fontSize: 16,
    color: "#fff",
    borderWidth: 1,
    borderColor: "#0F1624",
  },
  textArea: {
    height: 100,
    textAlignVertical: "top",
  },
  buttonGroup: {
    flexDirection: "row",
    gap: 12,
  },
  optionButton: {
    flex: 1,
    backgroundColor: "#121A2A",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#0F1624",
  },
  selectedOption: {
    backgroundColor: "#4DA3FF",
    borderColor: "#4DA3FF",
  },
  optionText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#AAB4C8",
  },
  modalFooter: {
    flexDirection: "row",
    padding: 20,
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: "#121A2A",
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#AAB4C8",
  },
  submitButton: {
    flex: 1,
    backgroundColor: "#4CAF50",
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
  },
});