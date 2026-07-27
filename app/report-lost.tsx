import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { auth } from "../firebase";
import { createLostItem, getLostItems, uploadImageToCloudinary } from "../services/firebaseService";

export default function ReportLost() {
  const router = useRouter();

  const [itemName, setItemName] = useState("");
  const [category, setCategory] = useState("Electronics");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [dateLost, setDateLost] = useState("");
  const [timeLost, setTimeLost] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  const categories = ["Electronics", "Wallet", "Jewelry", "Documents", "Clothing", "Others"];

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 1,
      });

      if (!result.canceled) {
        const asset = result.assets[0];
        setImage(asset.uri);
        // In web environment, asset.file is available
        if (asset.file) {
          setImageFile(asset.file);
        }
      }
    } catch (error) {
      console.log("Error picking image:", error);
      Alert.alert("Error", "Failed to pick image");
    }
  };

  
  const handleSubmit = async () => {
    if (!itemName || !category || !description || !location) {
      Alert.alert("Error", "Please fill all required fields");
      return;
    }

    if (!auth.currentUser) {
      Alert.alert("Error", "Please login to report lost item");
      return;
    }

    setIsSubmitting(true);

    try {
      let imageUrl = "";
      if (image) {
        try {
          const imageSource = imageFile || image;
          imageUrl = await uploadImageToCloudinary(imageSource);
          console.log("Image uploaded successfully:", imageUrl);
        } catch (imageError: any) {
          console.log("Image upload failed, continuing without image:", imageError);
          Alert.alert("Image Upload Failed", "Your item will be submitted without an image. Try uploading an image again later.");
          imageUrl = "";
        }
      }

      const itemData = {
        itemName,
        category,
        description,
        location,
        dateLost,
        timeLost,
        image: imageUrl,
        reportedBy: auth.currentUser.displayName || "Anonymous",
        reporterId: auth.currentUser.uid,
      };

      await createLostItem(itemData);

      // Update the lost items count dynamically
      const lostItems = await getLostItems();
      console.log("Lost items count after submission:", lostItems.length);

      Alert.alert("Success", "Lost item reported successfully");
      router.replace("/(tabs)/lost");
    } catch (error: any) {
      Alert.alert("Error", error.message || "Failed to report lost item");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#4DA3FF" />
        </TouchableOpacity>
        <Text style={styles.title}>Report Lost Item</Text>
      </View>

      <View style={styles.form}>
        {/* Image Upload */}
        <View style={styles.imageSection}>
          <Text style={styles.sectionTitle}>Photo (Optional)</Text>
          <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
            {image ? (
              <Image source={{ uri: image }} style={styles.previewImage} />
            ) : (
              <View style={styles.imagePlaceholder}>
                <Ionicons name="camera-outline" size={40} color="#8892A6" />
                <Text style={styles.imagePlaceholderText}>Tap to add photo</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Item Name */}
        <Text style={styles.label}>Item Name *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g., iPhone 13 Pro, Black Wallet"
          placeholderTextColor="#8892A6"
          value={itemName}
          onChangeText={setItemName}
        />

        {/* Category */}
        <Text style={styles.label}>Category *</Text>
        <View style={styles.categoryContainer}>
          {categories.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[
                styles.categoryChip,
                category === cat && styles.selectedCategory
              ]}
              onPress={() => setCategory(cat)}
            >
              <Text style={[
                styles.categoryText,
                category === cat && styles.selectedCategoryText
              ]}>
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Description */}
        <Text style={styles.label}>Description *</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Describe the item in detail..."
          placeholderTextColor="#8892A6"
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={4}
        />

        {/* Location */}
        <Text style={styles.label}>Location *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g., Library 2nd Floor, Cafeteria"
          placeholderTextColor="#8892A6"
          value={location}
          onChangeText={setLocation}
        />

        {/* Date and Time */}
        <View style={styles.dateTimeRow}>
          <View style={styles.dateTimeItem}>
            <Text style={styles.label}>Date Lost</Text>
            <TouchableOpacity 
              style={styles.pickerButton} 
              onPress={() => {
                const today = new Date();
                const formattedDate = `${(today.getMonth() + 1).toString().padStart(2, '0')}/${today.getDate().toString().padStart(2, '0')}/${today.getFullYear()}`;
                setDateLost(formattedDate);
              }}
            >
              <Text style={styles.pickerButtonText}>
                {dateLost || "Tap to set today's date"}
              </Text>
              <Ionicons name="calendar-outline" size={20} color="#4DA3FF" />
            </TouchableOpacity>
          </View>
          <View style={styles.dateTimeItem}>
            <Text style={styles.label}>Time Lost</Text>
            <TouchableOpacity 
              style={styles.pickerButton} 
              onPress={() => {
                const now = new Date();
                const hours = now.getHours();
                const minutes = now.getMinutes();
                const ampm = hours >= 12 ? 'PM' : 'AM';
                const formattedHours = hours % 12 || 12;
                const formattedTime = `${formattedHours}:${minutes.toString().padStart(2, '0')} ${ampm}`;
                setTimeLost(formattedTime);
              }}
            >
              <Text style={styles.pickerButtonText}>
                {timeLost || "Tap to set current time"}
              </Text>
              <Ionicons name="time-outline" size={20} color="#4DA3FF" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Submit Button */}
        <TouchableOpacity 
          style={[styles.submitButton, isSubmitting && styles.disabledButton]} 
          onPress={handleSubmit}
          disabled={isSubmitting}
        >
          <Text style={styles.submitButtonText}>
            {isSubmitting ? "Submitting..." : "Submit Report"}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B0F1A",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  backButton: {
    position: "absolute",
    left: 20,
    zIndex: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    color: "#fff",
    textAlign: "center",
  },
  form: {
    backgroundColor: "#121A2A",
    marginHorizontal: 20,
    borderRadius: 16,
    padding: 20,
  },
  imageSection: {
    alignItems: "center",
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
    marginBottom: 10,
  },
  imagePicker: {
    width: 120,
    height: 120,
    borderRadius: 12,
    backgroundColor: "#1A2332",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  previewImage: {
    width: "100%",
    height: "100%",
    borderRadius: 12,
  },
  imagePlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 12,
    backgroundColor: "#1A2332",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#2A3550",
    borderStyle: "dashed",
  },
  imagePlaceholderText: {
    color: "#8892A6",
    fontSize: 12,
    marginTop: 8,
    textAlign: "center",
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#fff",
    marginBottom: 8,
  },
  input: {
    backgroundColor: "#0F1624",
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
    color: "#fff",
    marginBottom: 16,
  },
  textArea: {
    height: 100,
    textAlignVertical: "top",
  },
  categoryContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 16,
  },
  categoryChip: {
    backgroundColor: "#1A2332",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    marginBottom: 8,
  },
  selectedCategory: {
    backgroundColor: "#4DA3FF",
  },
  categoryText: {
    color: "#AAB4C8",
    fontSize: 14,
    fontWeight: "500",
  },
  selectedCategoryText: {
    color: "#fff",
  },
  dateTimeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  dateTimeItem: {
    flex: 1,
    marginRight: 8,
  },
  pickerButton: {
    backgroundColor: "#0F1624",
    borderRadius: 10,
    padding: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#2A3550",
  },
  pickerButtonText: {
    color: "#fff",
    fontSize: 16,
    flex: 1,
  },
  submitButton: {
    backgroundColor: "#4DA3FF",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 20,
  },
  disabledButton: {
    backgroundColor: "#2A3550",
  },
  submitButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});
