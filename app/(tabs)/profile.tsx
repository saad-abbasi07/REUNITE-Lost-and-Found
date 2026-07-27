import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from "expo-router";
import { signOut } from "firebase/auth";
import { useEffect, useState } from "react";
import { Alert, FlatList, Image, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { auth } from "../../firebase";
import { getFoundItems, getLostItems, getUserProfile, updateUserProfile, uploadImageToCloudinary } from "../../services/firebaseService";

interface UserProfile {
  name: string;
  email: string;
  rollNo: string;
  profilePicture?: string;
}

interface Report {
  id: string;
  itemName: string;
  category: string;
  status: string;
  type: 'lost' | 'found';
  createdAt: any;
}

export default function Profile() {
  const router = useRouter();
  const [userProfile, setUserProfile] = useState<UserProfile>({
    name: "Student",
    email: "",
    rollNo: ""
  });
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [reportsModalVisible, setReportsModalVisible] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "",
    email: "",
    rollNo: "",
    profilePicture: ""
  });
  const [reports, setReports] = useState<Report[]>([]);

  useEffect(() => {
    loadUserProfile();
  }, []);

  const loadUserProfile = async () => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        // Fallback to AsyncStorage if not logged in
        const userData = await AsyncStorage.getItem("user");
        if (userData) {
          const user = JSON.parse(userData);
          setUserProfile({
            name: user.name || "Student",
            email: user.email || "",
            rollNo: user.rollNo || "",
            profilePicture: user.profilePicture
          });
          setEditForm({
            name: user.name || "",
            email: user.email || "",
            rollNo: user.rollNo || "",
            profilePicture: user.profilePicture || ""
          });
        }
        return;
      }

      // Load from Firestore
      const userProfileData = await getUserProfile(currentUser.uid);
      setUserProfile({
        name: userProfileData.name || "Student",
        email: userProfileData.email || currentUser.email || "",
        rollNo: userProfileData.rollNo || "",
        profilePicture: userProfileData.profilePicture
      });
      setEditForm({
        name: userProfileData.name || "",
        email: userProfileData.email || currentUser.email || "",
        rollNo: userProfileData.rollNo || "",
        profilePicture: userProfileData.profilePicture || ""
      });

      // Also update AsyncStorage as cache
      await AsyncStorage.setItem("user", JSON.stringify({
        name: userProfileData.name || "Student",
        email: userProfileData.email || currentUser.email || "",
        rollNo: userProfileData.rollNo || "",
        profilePicture: userProfileData.profilePicture
      }));
    } catch (error) {
      console.log("Error loading user profile:", error);
      // Fallback to AsyncStorage
      try {
        const userData = await AsyncStorage.getItem("user");
        if (userData) {
          const user = JSON.parse(userData);
          setUserProfile({
            name: user.name || "Student",
            email: user.email || "",
            rollNo: user.rollNo || "",
            profilePicture: user.profilePicture
          });
          setEditForm({
            name: user.name || "",
            email: user.email || "",
            rollNo: user.rollNo || "",
            profilePicture: user.profilePicture || ""
          });
        }
      } catch (fallbackError) {
        console.log("Error loading from AsyncStorage:", fallbackError);
      }
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      await AsyncStorage.removeItem("user");
      Alert.alert("Success", "Logged out successfully");
      router.replace("/auth/login");
    } catch (error: any) {
      Alert.alert("Error", error.message || "Logout failed");
    }
  };

  const handleEditProfile = () => {
    setEditForm({
      name: userProfile.name,
      email: userProfile.email,
      rollNo: userProfile.rollNo,
      profilePicture: userProfile.profilePicture || ""
    });
    setEditModalVisible(true);
  };

  const handlePickProfilePicture = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.5,
      });

      if (!result.canceled && result.assets[0]) {
        const imageUrl = await uploadImageToCloudinary(result.assets[0].uri);
        setEditForm({ ...editForm, profilePicture: imageUrl });
      }
    } catch (error) {
      Alert.alert("Error", "Failed to upload profile picture");
      console.log("Error uploading profile picture:", error);
    }
  };

  const saveProfile = async () => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        Alert.alert("Error", "You must be logged in to update your profile");
        return;
      }

      const updatedProfile = {
        name: editForm.name,
        email: editForm.email,
        rollNo: editForm.rollNo,
        profilePicture: editForm.profilePicture
      };

      // Save to Firestore
      await updateUserProfile(currentUser.uid, updatedProfile);

      // Update local state
      setUserProfile(updatedProfile);
      
      // Update AsyncStorage as cache
      await AsyncStorage.setItem("user", JSON.stringify(updatedProfile));
      
      setEditModalVisible(false);
      Alert.alert("Success", "Profile updated successfully");
    } catch (error) {
      console.error("Error updating profile:", error);
      Alert.alert("Error", "Failed to update profile");
    }
  };

  const handleViewReports = async () => {
    try {
      const lostItems = await getLostItems();
      const foundItems = await getFoundItems();
      
      const allReports: Report[] = [
        ...lostItems.map((item: any) => ({
          id: item.id,
          itemName: item.itemName,
          category: item.category,
          status: item.status,
          type: 'lost' as const,
          createdAt: item.createdAt
        })),
        ...foundItems.map((item: any) => ({
          id: item.id,
          itemName: item.itemName,
          category: item.category,
          status: item.status,
          type: 'found' as const,
          createdAt: item.createdAt
        }))
      ];
      
      setReports(allReports);
      setReportsModalVisible(true);
    } catch (error) {
      Alert.alert("Error", "Failed to load reports");
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending": return "#FF9800";
      case "matched": return "#4CAF50";
      case "under_review": return "#9C27B0";
      default: return "#8892A6";
    }
  };

  const renderReportItem = ({ item }: { item: Report }) => (
    <View style={styles.reportCard}>
      <View style={styles.reportHeader}>
        <View style={styles.reportIcon}>
          <Ionicons 
            name={item.type === 'lost' ? 'cube-outline' : 'checkmark-circle-outline'} 
            size={20} 
            color={item.type === 'lost' ? '#FF9800' : '#4CAF50'} 
          />
        </View>
        <View style={styles.reportInfo}>
          <Text style={styles.reportTitle}>{item.itemName}</Text>
          <Text style={styles.reportCategory}>{item.category}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
          <Text style={styles.statusText}>{item.status.replace('_', ' ')}</Text>
        </View>
      </View>
    </View>
  );

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>

      {/* HEADER */}
      <Text style={styles.title}>My Profile</Text>

      {/* PROFILE CARD */}
      <View style={styles.card}>

        {userProfile.profilePicture ? (
          <Image source={{ uri: userProfile.profilePicture }} style={styles.avatar} />
        ) : (
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{userProfile.name.charAt(0).toUpperCase()}</Text>
          </View>
        )}

        <Text style={styles.name}>{userProfile.name}</Text>
        <Text style={styles.email}>{userProfile.email || "No email"}</Text>
        <Text style={styles.roll}>{userProfile.rollNo ? `Roll No: ${userProfile.rollNo}` : ""}</Text>

      </View>

      {/* ACTIONS */}
      <View style={styles.actionBox}>

        <TouchableOpacity style={styles.button} onPress={handleEditProfile}>
          <Ionicons name="person-outline" size={20} color="#4DA3FF" />
          <Text style={styles.buttonText}>Edit Profile</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.button, { backgroundColor: "#1A2235" }]} onPress={handleViewReports}>
          <Ionicons name="document-text-outline" size={20} color="#4CAF50" />
          <Text style={styles.buttonText}>My Reports</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.button, { backgroundColor: "#2A1A1A" }]} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color="#FF5C5C" />
          <Text style={[styles.buttonText, { color: "#FF5C5C" }]}>
            Logout
          </Text>
        </TouchableOpacity>

      </View>

      {/* EDIT PROFILE MODAL */}
      <Modal
        visible={editModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setEditModalVisible(false)}>
              <Text style={styles.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Edit Profile</Text>
            <TouchableOpacity onPress={saveProfile}>
              <Text style={styles.modalSubmitText}>Save</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.modalContent}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Profile Picture</Text>
              <TouchableOpacity style={styles.profilePictureUpload} onPress={handlePickProfilePicture}>
                {editForm.profilePicture ? (
                  <Image source={{ uri: editForm.profilePicture }} style={styles.profilePicturePreview} />
                ) : (
                  <View style={styles.profilePicturePlaceholder}>
                    <Ionicons name="camera-outline" size={32} color="#8892A6" />
                    <Text style={styles.profilePicturePlaceholderText}>Tap to upload</Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Name</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter your name"
                placeholderTextColor="#8892A6"
                value={editForm.name}
                onChangeText={(text) => setEditForm({ ...editForm, name: text })}
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter your email"
                placeholderTextColor="#8892A6"
                value={editForm.email}
                onChangeText={(text) => setEditForm({ ...editForm, email: text })}
                keyboardType="email-address"
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Roll Number</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter your roll number"
                placeholderTextColor="#8892A6"
                value={editForm.rollNo}
                onChangeText={(text) => setEditForm({ ...editForm, rollNo: text })}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* REPORTS MODAL */}
      <Modal
        visible={reportsModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setReportsModalVisible(false)}>
              <Text style={styles.modalCancelText}>Close</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>My Reports</Text>
            <View style={styles.placeholder} />
          </View>
          <FlatList
            data={reports}
            renderItem={renderReportItem}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.reportsList}
            ListEmptyComponent={() => (
              <View style={styles.emptyContainer}>
                <Ionicons name="document-text-outline" size={48} color="#8892A6" />
                <Text style={styles.emptyText}>No reports found</Text>
              </View>
            )}
          />
        </View>
      </Modal>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B0F1A",
    padding: 20,
  },

  title: {
    fontSize: 28,
    fontWeight: "800",
    color: "#4DA3FF",
    marginTop: 40,
    marginBottom: 20,
  },

  card: {
    backgroundColor: "#121A2A",
    padding: 20,
    borderRadius: 16,
    alignItems: "center",
  },

  avatar: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: "#4DA3FF",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },

  avatarText: {
    color: "#fff",
    fontSize: 26,
    fontWeight: "800",
  },

  name: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
  },

  email: {
    color: "#AAB4C8",
    marginTop: 5,
  },

  roll: {
    color: "#4DA3FF",
    marginTop: 5,
  },

  actionBox: {
    marginTop: 20,
  },

  button: {
    backgroundColor: "#121A2A",
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
  },

  buttonText: {
    color: "#fff",
    fontWeight: "600",
    marginLeft: 8,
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

  placeholder: {
    width: 40,
  },

  modalContent: {
    padding: 20,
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

  profilePictureUpload: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#0F1624",
    borderWidth: 2,
    borderColor: "#4DA3FF",
    alignSelf: "center",
    marginBottom: 20,
    overflow: "hidden",
  },

  profilePicturePreview: {
    width: "100%",
    height: "100%",
  },

  profilePicturePlaceholder: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },

  profilePicturePlaceholderText: {
    color: "#8892A6",
    fontSize: 12,
    marginTop: 8,
  },

  // REPORTS
  reportsList: {
    padding: 20,
  },

  reportCard: {
    backgroundColor: "#121A2A",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },

  reportHeader: {
    flexDirection: "row",
    alignItems: "center",
  },

  reportIcon: {
    width: 40,
    height: 40,
    backgroundColor: "#0F1624",
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },

  reportInfo: {
    flex: 1,
  },

  reportTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
  },

  reportCategory: {
    fontSize: 12,
    color: "#AAB4C8",
    marginTop: 2,
  },

  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },

  statusText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#fff",
  },

  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },

  emptyText: {
    color: "#8892A6",
    fontSize: 16,
    marginTop: 12,
  },
});