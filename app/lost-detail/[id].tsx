import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Image, Modal, ScrollView, Share, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { auth } from "../../firebase";
import { createOrGetChatRoom } from "../../services/firebaseService";

interface LostItem {
  id: string;
  itemName: string;
  category: string;
  description: string;
  location: string;
  dateLost: string;
  timeLost: string;
  status: string;
  image: string | null;
  reportedBy: string;
  timestamp: string;
  contactPhone?: string;
  contactEmail?: string;
  reporterId?: string;
}

export default function LostItemDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [item, setItem] = useState<LostItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [imageLoading, setImageLoading] = useState(true);
  const [imageError, setImageError] = useState(false);
  const [isCreatingChat, setIsCreatingChat] = useState(false);

  useEffect(() => {
    loadItemDetail();
  }, [id]);


  const loadItemDetail = async () => {
    try {
      // In a real app, you would fetch the specific item by ID from Firebase
      // For now, we'll use the getLostItems function and filter
      const { getLostItems } = require("../../services/firebaseService");
      const items = await getLostItems();
      const foundItem = items.find((i: LostItem) => i.id === id);
      console.log("Found item:", foundItem);
      console.log("Item image:", foundItem?.image);
      console.log("Image type:", typeof foundItem?.image);
      console.log("Image truthy:", !!foundItem?.image);
      
      // Check if image is a Firebase Storage URL (blocked)
      if (foundItem?.image && foundItem.image.includes('firebasestorage')) {
        console.log("Detected Firebase Storage URL, marking as error");
        setImageError(true);
        setImageLoading(false);
      }
      
      setItem(foundItem || null);
    } catch (error) {
      console.log("Error loading item detail:", error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending": return "#FF9800";
      case "under_review": return "#4DA3FF";
      case "matched": return "#4CAF50";
      default: return "#8892A6";
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case "pending": return "Pending";
      case "under_review": return "Under Review";
      case "matched": return "Matched";
      default: return "Unknown";
    }
  };

  const handleStartChat = async () => {
    if (!auth.currentUser) {
      Alert.alert("Login Required", "Please log in to contact the reporter.");
      return;
    }
    
    if (!item?.reporterId) {
      // Fallback for older items without a reporterId
      Alert.alert("Notice", "This is an older item and direct messaging is not supported. Please use the contact details provided in the description if available.");
      return;
    }

    if (auth.currentUser.uid === item.reporterId) {
      Alert.alert("Notice", "You reported this item.");
      return;
    }

    try {
      setIsCreatingChat(true);
      const chatId = await createOrGetChatRoom(auth.currentUser.uid, item.reporterId, item.id);
      setIsCreatingChat(false);
      router.push(`/messages/${chatId}?otherUserName=${encodeURIComponent(item.reportedBy)}`);
    } catch (error) {
      setIsCreatingChat(false);
      Alert.alert("Error", "Could not start chat. Please try again later.");
      console.error(error);
    }
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `LOST ITEM: ${item?.itemName}\n\nCategory: ${item?.category}\nDescription: ${item?.description}\nLocation: ${item?.location}\nDate Lost: ${item?.dateLost}\n\nHelp find this item!`,
      });
    } catch (error) {
      Alert.alert("Error", "Failed to share item");
    }
  };

  const handleCallPhone = () => {
    if (item?.contactPhone) {
      Alert.alert("Call", `Call ${item.contactPhone}?`, [
        { text: "Cancel", style: "cancel" },
        { text: "Call", onPress: () => console.log("Calling:", item.contactPhone) }
      ]);
    }
  };

  const handleSendEmail = () => {
    if (item?.contactEmail) {
      Alert.alert("Email", `Send email to ${item.contactEmail}?`, [
        { text: "Cancel", style: "cancel" },
        { text: "Email", onPress: () => console.log("Emailing:", item.contactEmail) }
      ]);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4DA3FF" />
      </View>
    );
  }

  if (!item) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle-outline" size={48} color="#8892A6" />
        <Text style={styles.errorText}>Item not found</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Item Details</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* IMAGE SECTION */}
        {item.image && !imageError ? (
          <View style={styles.imageContainer}>
            {imageLoading && (
              <View style={styles.imageLoadingContainer}>
                <ActivityIndicator size="large" color="#4DA3FF" />
              </View>
            )}
            <Image 
              source={{ uri: item.image }} 
              style={styles.itemImage}
              onLoadStart={() => setImageLoading(true)}
              onLoadEnd={() => setImageLoading(false)}
              onError={() => {
                console.log('Image load error:', item.image);
                setImageError(true);
                setImageLoading(false);
              }}
            />
            <View style={styles.imageOverlay}>
              <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
                <Text style={styles.statusText}>{getStatusText(item.status)}</Text>
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.placeholderImage}>
            <Ionicons name="image-outline" size={64} color="#4DA3FF" />
            <Text style={styles.placeholderText}>{imageError ? "Image Failed to Load" : "No Image"}</Text>
          </View>
        )}

        {/* ITEM INFO CARD */}
        <View style={styles.infoCard}>
          <View style={styles.itemHeader}>
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText}>{item.category}</Text>
            </View>
            <Text style={styles.itemName}>{item.itemName}</Text>
          </View>
          
          <View style={styles.infoGrid}>
            <View style={styles.infoItem}>
              <View style={styles.infoIcon}>
                <Ionicons name="location-outline" size={20} color="#4DA3FF" />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Location</Text>
                <Text style={styles.infoValue}>{item.location}</Text>
              </View>
            </View>
            
            <View style={styles.infoItem}>
              <View style={styles.infoIcon}>
                <Ionicons name="calendar-outline" size={20} color="#4DA3FF" />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Date Lost</Text>
                <Text style={styles.infoValue}>{item.dateLost}</Text>
              </View>
            </View>
            
            <View style={styles.infoItem}>
              <View style={styles.infoIcon}>
                <Ionicons name="time-outline" size={20} color="#4DA3FF" />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Time Lost</Text>
                <Text style={styles.infoValue}>{item.timeLost}</Text>
              </View>
            </View>
            
            <View style={styles.infoItem}>
              <View style={styles.infoIcon}>
                <Ionicons name="person-outline" size={20} color="#4DA3FF" />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Reported By</Text>
                <Text style={styles.infoValue}>{item.reportedBy}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* DESCRIPTION CARD */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="document-text-outline" size={24} color="#4DA3FF" />
            <Text style={styles.cardTitle}>Description</Text>
          </View>
          <Text style={styles.cardText}>{item.description}</Text>
        </View>

        {/* ITEM ID CARD */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="pricetag-outline" size={24} color="#4DA3FF" />
            <Text style={styles.cardTitle}>Item ID</Text>
          </View>
          <Text style={styles.cardText}>{item.id}</Text>
        </View>

        {/* ACTION BUTTONS */}
        <View style={styles.actionButtons}>
          <TouchableOpacity 
            style={styles.contactButton} 
            onPress={handleStartChat}
            disabled={isCreatingChat}
          >
            {isCreatingChat ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Ionicons name="chatbubbles-outline" size={20} color="#fff" />
                <Text style={styles.contactButtonText}>Message Reporter</Text>
              </>
            )}
          </TouchableOpacity>
          <TouchableOpacity style={styles.shareButton} onPress={handleShare}>
            <Ionicons name="share-outline" size={20} color="#4DA3FF" />
            <Text style={styles.shareButtonText}>Share</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B0F1A",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#0B0F1A",
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#0B0F1A",
    padding: 20,
  },
  errorText: {
    fontSize: 18,
    color: "#AAB4C8",
    marginTop: 12,
  },
  backButton: {
    padding: 8,
  },
  backButtonText: {
    color: "#4DA3FF",
    fontSize: 16,
    marginTop: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 40,
    paddingBottom: 16,
    backgroundColor: "#0B0F1A",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#fff",
    flex: 1,
    textAlign: "center",
  },
  headerSpacer: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  imageContainer: {
    position: 'relative',
    width: '100%',
    height: 300,
  },
  imageLoadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#121A2A',
    zIndex: 1,
  },
  itemImage: {
    width: "100%",
    height: 300,
    resizeMode: "cover",
  },
  imageOverlay: {
    position: "absolute",
    bottom: 20,
    left: 20,
    right: 20,
  },
  placeholderImage: {
    width: "100%",
    height: 300,
    backgroundColor: "#121A2A",
    justifyContent: "center",
    alignItems: "center",
  },
  placeholderText: {
    fontSize: 16,
    color: "#8892A6",
    marginTop: 12,
  },
  statusBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#fff",
  },
  infoCard: {
    backgroundColor: "#121A2A",
    margin: 20,
    borderRadius: 16,
    padding: 20,
  },
  itemHeader: {
    marginBottom: 20,
  },
  categoryBadge: {
    backgroundColor: "rgba(77, 163, 255, 0.2)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    alignSelf: "flex-start",
    marginBottom: 12,
  },
  categoryText: {
    color: "#4DA3FF",
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  itemName: {
    fontSize: 24,
    fontWeight: "700",
    color: "#fff",
  },
  infoGrid: {
    gap: 16,
  },
  infoItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  infoIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(77, 163, 255, 0.1)",
    justifyContent: "center",
    alignItems: "center",
  },
  infoContent: {
    flex: 1,
    marginLeft: 12,
  },
  infoLabel: {
    fontSize: 12,
    color: "#8892A6",
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 16,
    color: "#fff",
    fontWeight: "500",
  },
  card: {
    backgroundColor: "#121A2A",
    marginHorizontal: 20,
    marginBottom: 16,
    borderRadius: 16,
    padding: 20,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
    marginLeft: 12,
  },
  cardText: {
    fontSize: 15,
    color: "#AAB4C8",
    lineHeight: 22,
  },
  actionButtons: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingVertical: 24,
    gap: 12,
  },
  contactButton: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "#4DA3FF",
    borderRadius: 12,
    paddingVertical: 16,
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  contactButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
  },
  shareButton: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "#121A2A",
    borderRadius: 12,
    paddingVertical: 16,
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  shareButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#4DA3FF",
  },

  // MODAL
  modalContainer: {
    flex: 1,
    backgroundColor: "#0B0F1A",
  },

  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 40,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#121A2A",
  },

  modalCancelText: {
    color: "#8892A6",
    fontSize: 16,
  },

  modalTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#fff",
  },

  modalSubmitText: {
    color: "#4DA3FF",
    fontSize: 16,
    fontWeight: "600",
  },

  modalContent: {
    padding: 20,
  },

  modalInfo: {
    fontSize: 16,
    color: "#AAB4C8",
    marginBottom: 12,
  },

  placeholder: {
    width: 40,
  },

  contactOption: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#121A2A",
    padding: 16,
    borderRadius: 12,
    marginTop: 12,
  },

  contactOptionText: {
    flex: 1,
    marginLeft: 12,
  },

  contactOptionLabel: {
    fontSize: 14,
    color: "#8892A6",
    marginBottom: 4,
  },

  contactOptionValue: {
    fontSize: 16,
    color: "#fff",
    fontWeight: "600",
  },

  noContactInfo: {
    fontSize: 16,
    color: "#8892A6",
    textAlign: "center",
    marginTop: 20,
  },
});
