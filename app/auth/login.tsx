import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { KeyboardAvoidingView, Platform, ScrollView, Alert, StyleSheet, Text, TextInput, TouchableOpacity, View, Modal } from "react-native";
import { useRouter } from "expo-router";
import { signInWithEmailAndPassword, reload, signOut, sendPasswordResetEmail } from "firebase/auth";
import { useRef, useState } from "react";
import { auth } from "../../firebase";
import { getUserProfile } from "../../services/firebaseService";

export default function Login() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [resetModalVisible, setResetModalVisible] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  
  const passwordInputRef = useRef<TextInput>(null);

  const handleForgotPassword = async () => {
    if (!resetEmail) {
      Alert.alert("Error", "Please enter your email address");
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(resetEmail.trim())) {
      Alert.alert("Error", "Please enter a valid email address");
      return;
    }
    try {
      await sendPasswordResetEmail(auth, resetEmail.trim());
      Alert.alert("Success", "Password reset email sent! Check your inbox.");
      setResetModalVisible(false);
      setResetEmail("");
    } catch (error: any) {
      Alert.alert("Error", error.message || "Failed to send reset email");
    }
  };

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert("Error", "Please enter email and password");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      Alert.alert("Error", "Please enter a valid email address");
      return;
    }

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
      const user = userCredential.user;

      // Reload user to get latest emailVerified flag
      await reload(user);

      if (!user.emailVerified) {
        // Not verified: navigate to verification screen without signing out
        Alert.alert("Verification Required", "Please verify your email to continue.");
        router.replace("/auth/verify-email");
        return;
      }
      
      // Get user profile from Firestore
      const userProfile = await getUserProfile(user.uid);

      // Handle case where profile document doesn't exist
      if (!userProfile || !userProfile.role) {
        Alert.alert("Error", "Account profile not found. Please contact support or re-register.");
        return;
      }

      // Save user data to AsyncStorage for use across the app
      await AsyncStorage.setItem("user", JSON.stringify({
        uid: user.uid,
        email: user.email,
        name: userProfile.name || "",
        role: userProfile.role || "student",
      }));
      
      Alert.alert("Success", "Login successful");

      if (userProfile.role === "student") {
        router.replace("/(tabs)");
      } else if (userProfile.role === "admin") {
        router.replace("/admin");
      } else {
        Alert.alert("Error", "Unknown role. Please contact support.");
      }
    } catch (error: any) {
      Alert.alert("Error", error.message || "Login failed");
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        <View style={styles.container}>

      <Text style={styles.title}>REUNITE</Text>
      <Text style={styles.subtitle}>Login to continue</Text>

      <View style={styles.card}>
        <TextInput
          placeholder="Email"
          placeholderTextColor="#8892a6"
          style={styles.input}
          onChangeText={setEmail}
          onSubmitEditing={() => passwordInputRef.current?.focus()}
          blurOnSubmit={false}
          returnKeyType="next"
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <View style={styles.passwordContainer}>
          <TextInput
            placeholder="Password"
            placeholderTextColor="#8892a6"
            secureTextEntry={!showPassword}
            style={styles.passwordInput}
            onChangeText={setPassword}
            ref={passwordInputRef}
            returnKeyType="done"
          />
          <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeIcon}>
            <Ionicons name={showPassword ? "eye-off" : "eye"} size={20} color="#8892a6" />
          </TouchableOpacity>
        </View>

        <TouchableOpacity onPress={() => { setResetEmail(email); setResetModalVisible(true); }}>
          <Text style={styles.forgotPassword}>Forgot Password?</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.button} onPress={handleLogin}>
          <Text style={styles.buttonText}>Login</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push("/auth/signup")}>
          <Text style={styles.link}>Create Student Account</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push("/auth/admin-signup")}>
          <Text style={styles.adminLink}>Create Admin Account</Text>
        </TouchableOpacity>

        </View>
      </View>

      {/* Forget Password Modal */}
      <Modal visible={resetModalVisible} transparent animationType="fade">
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Reset Password</Text>
            <Text style={styles.modalSubtitle}>Enter your email to receive a password reset link.</Text>
            <TextInput
              placeholder="Email"
              placeholderTextColor="#8892a6"
              style={styles.input}
              onChangeText={setResetEmail}
              value={resetEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <TouchableOpacity style={styles.button} onPress={handleForgotPassword}>
              <Text style={styles.buttonText}>Send Reset Link</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelButton} onPress={() => setResetModalVisible(false)}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      </ScrollView>
    </KeyboardAvoidingView>

  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B0F1A",
    justifyContent: "center",
    padding: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: "800",
    color: "#4DA3FF",
    textAlign: "center",
  },
  subtitle: {
    color: "#AAB4C8",
    textAlign: "center",
    marginBottom: 20,
  },
  card: {
    backgroundColor: "#121A2A",
    padding: 20,
    borderRadius: 16,
  },
  input: {
    backgroundColor: "#0F1624",
    padding: 14,
    borderRadius: 10,
    marginBottom: 12,
    color: "#fff",
  },
  button: {
    backgroundColor: "#4DA3FF",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 10,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "600",
  },
  link: {
    color: "#AAB4C8",
    textAlign: "center",
    marginTop: 15,
  },
  adminLink: {
    color: "#4DA3FF",
    textAlign: "center",
    marginTop: 10,
    fontWeight: "500",
  },
  forgotPassword: {
    color: "#AAB4C8",
    textAlign: "right",
    marginBottom: 15,
  },
  modalContainer: {
    flex: 1,
    justifyContent: "center",
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    padding: 20,
  },
  modalContent: {
    backgroundColor: "#121A2A",
    padding: 20,
    borderRadius: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 10,
    textAlign: "center",
  },
  modalSubtitle: {
    color: "#AAB4C8",
    marginBottom: 20,
    textAlign: "center",
  },
  cancelButton: {
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 10,
  },
  cancelButtonText: {
    color: "#AAB4C8",
    fontWeight: "600",
  },
  passwordContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0F1624",
    borderRadius: 10,
    marginBottom: 12,
  },
  passwordInput: {
    flex: 1,
    padding: 14,
    color: "#fff",
  },
  eyeIcon: {
    padding: 14,
  },
});