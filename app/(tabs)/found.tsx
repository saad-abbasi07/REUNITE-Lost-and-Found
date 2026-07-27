import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { FlatList, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { auth } from "../../firebase";
import { getFoundItems } from "../../services/firebaseService";

interface FoundItem {
  id: string;
  itemName: string;
  category: string;
  description: string;
  location: string;
  dateFound: string;
  timeFound: string;
  status: string;
  image: null;
  reportedBy: string;
  timestamp: string;
}

export default function FoundItems() {
  const router = useRouter();
  const [userName, setUserName] = useState("Student");
  const [foundItems, setFoundItems] = useState<FoundItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  useEffect(() => {
    loadUserData();
    loadFoundItems();
  }, []);

  const loadUserData = async () => {
    try {
      const currentUser = auth.currentUser;
      if (currentUser) {
        setUserName(currentUser.displayName || "Student");
      }
    } catch (error) {
      console.log("Error loading user data:", error);
    }
  };

  const loadFoundItems = async () => {
    try {
      const items = await getFoundItems();
      setFoundItems(items);
    } catch (error) {
      console.log("Error loading found items:", error);
    }
  };

  const categories = ["All", "Electronics", "Documents", "Jewelry", "Clothing", "Others"];

  const getStatusColor = (status: string) => {
    switch (status) {
      case "available": return "#4CAF50";
      case "claimed": return "#8892A6";
      default: return "#8892A6";
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case "available": return "Available";
      case "claimed": return "Claimed";
      default: return "Unknown";
    }
  };

  const filteredItems = foundItems.filter((item: FoundItem) => {
    const matchesSearch = item.itemName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         item.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "All" || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const renderFoundItem = ({ item }: { item: FoundItem }) => (
    <TouchableOpacity style={styles.itemCard} onPress={() => router.push(`/found-detail/${item.id}` as any)}>
      <View style={styles.itemHeader}>
        <View style={styles.itemInfo}>
          <Text style={styles.itemName}>{item.itemName}</Text>
          <Text style={styles.itemCategory}>{item.category}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
          <Text style={styles.statusText}>{getStatusText(item.status)}</Text>
        </View>
      </View>
      
      <Text style={styles.itemDescription} numberOfLines={2}>{item.description}</Text>
      
      <View style={styles.itemDetails}>
        <View style={styles.detailItem}>
          <Ionicons name="location-outline" size={16} color="#8892A6" />
          <Text style={styles.detailText}>{item.location}</Text>
        </View>
        <View style={styles.detailItem}>
          <Ionicons name="time-outline" size={16} color="#8892A6" />
          <Text style={styles.detailText}>{item.dateFound} at {item.timeFound}</Text>
        </View>
      </View>
      
      <View style={styles.itemFooter}>
        <Text style={styles.reportedBy}>Found by {item.reportedBy}</Text>
        <TouchableOpacity style={styles.viewButton}>
          <Ionicons name="arrow-forward" size={16} color="#4DA3FF" />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      
      {/* HEADER */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Found Items</Text>
          <Text style={styles.subtitle}>Browse and search found items</Text>
        </View>
        <TouchableOpacity style={styles.addButton} onPress={() => router.push("/report-found" as any)}>
          <Ionicons name="add" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* SEARCH BAR */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color="#8892A6" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search found items..."
            placeholderTextColor="#8892A6"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </View>

      {/* CATEGORY FILTER */}
      <View style={styles.categoryContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {categories.map((category) => (
            <TouchableOpacity
              key={category}
              style={[
                styles.categoryChip,
                selectedCategory === category && styles.selectedCategory
              ]}
              onPress={() => setSelectedCategory(category)}
            >
              <Text style={[
                styles.categoryText,
                selectedCategory === category && styles.selectedCategoryText
              ]}>
                {category}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* STATS ROW */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{filteredItems.length}</Text>
          <Text style={styles.statLabel}>Total Items</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>
            {filteredItems.filter(item => item.status === 'available').length}
          </Text>
          <Text style={styles.statLabel}>Available</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>
            {filteredItems.filter(item => item.status === 'claimed').length}
          </Text>
          <Text style={styles.statLabel}>Claimed</Text>
        </View>
      </View>

      {/* ITEMS LIST */}
      <FlatList
        data={filteredItems}
        renderItem={renderFoundItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={() => (
          <View style={styles.emptyContainer}>
            <Ionicons name="search-outline" size={48} color="#8892A6" />
            <Text style={styles.emptyText}>No found items available</Text>
            <Text style={styles.emptySubtext}>Try adjusting your search or filters</Text>
          </View>
        )}
      />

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
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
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
  addButton: {
    width: 40,
    height: 40,
    backgroundColor: "#4DA3FF",
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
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

  // CATEGORIES
  categoryContainer: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  categoryChip: {
    backgroundColor: "#121A2A",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
  },
  selectedCategory: {
    backgroundColor: "#4DA3FF",
  },
  categoryText: {
    fontSize: 14,
    color: "#AAB4C8",
    fontWeight: "500",
  },
  selectedCategoryText: {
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

  // LIST
  listContainer: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  itemCard: {
    backgroundColor: "#121A2A",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  itemHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
    marginBottom: 4,
  },
  itemCategory: {
    fontSize: 12,
    color: "#4DA3FF",
    fontWeight: "500",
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
  itemDescription: {
    fontSize: 14,
    color: "#AAB4C8",
    marginBottom: 12,
    lineHeight: 20,
  },
  itemDetails: {
    marginBottom: 12,
  },
  detailItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  detailText: {
    fontSize: 12,
    color: "#8892A6",
    marginLeft: 8,
  },
  itemFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  reportedBy: {
    fontSize: 12,
    color: "#8892A6",
  },
  viewButton: {
    padding: 8,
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
});