import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { registerUser, sendVerificationEmail } from "../../services/firebaseService";

export default function AdminSignup() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [adminCode, setAdminCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showAdminCode, setShowAdminCode] = useState(false);
  
  const emailInputRef = useRef<TextInput>(null);
  const passwordInputRef = useRef<TextInput>(null);
  const confirmPasswordInputRef = useRef<TextInput>(null);
  const adminCodeInputRef = useRef<TextInput>(null);

  const handleAdminSignup = async () => {
    if (!name || !email || !password || !confirmPassword || !adminCode) {
      Alert.alert("Error", "Please fill all fields");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      Alert.alert("Error", "Please enter a valid email address (e.g. admin@example.com)");
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert("Error", "Passwords do not match");
      return;
    }

    if (adminCode !== "ADMIN123") {
      Alert.alert("Error", "Invalid admin code");
      return;
    }

    try {
      const adminData = {
        name,
        role: "admin",
      };

      const user = await registerUser(email.trim(), password, adminData);
      await sendVerificationEmail(user);

      Alert.alert(
        "Success", 
        "Admin account created. Please verify your email."
      );

      router.replace("/auth/verify-email");
    } catch (error: any) {
      Alert.alert("Error", error.message || "Admin registration failed");
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Create Admin Account</Text>
      <Text style={styles.subtitle}>Register as system administrator</Text>

      <View style={styles.card}>
        <TextInput
          placeholder="Full Name"
          placeholderTextColor="#8892a6"
          style={styles.input}
          onChangeText={setName}
          onSubmitEditing={() => emailInputRef.current?.focus()}
          blurOnSubmit={false}
          returnKeyType="next"
        />

        <TextInput
          placeholder="Email"
          placeholderTextColor="#8892a6"
          style={styles.input}
          onChangeText={setEmail}
          ref={emailInputRef}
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
            onSubmitEditing={() => confirmPasswordInputRef.current?.focus()}
            blurOnSubmit={false}
            returnKeyType="next"
          />
          <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeIcon}>
            <Ionicons name={showPassword ? "eye-off" : "eye"} size={20} color="#8892a6" />
          </TouchableOpacity>
        </View>

        <View style={styles.passwordContainer}>
          <TextInput
            placeholder="Confirm Password"
            placeholderTextColor="#8892a6"
            secureTextEntry={!showConfirmPassword}
            style={styles.passwordInput}
            onChangeText={setConfirmPassword}
            ref={confirmPasswordInputRef}
            onSubmitEditing={() => adminCodeInputRef.current?.focus()}
            blurOnSubmit={false}
            returnKeyType="next"
          />
          <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)} style={styles.eyeIcon}>
            <Ionicons name={showConfirmPassword ? "eye-off" : "eye"} size={20} color="#8892a6" />
          </TouchableOpacity>
        </View>

        <View style={styles.passwordContainer}>
          <TextInput
            placeholder="Admin Code"
            placeholderTextColor="#8892a6"
            secureTextEntry={!showAdminCode}
            style={styles.passwordInput}
            onChangeText={setAdminCode}
            ref={adminCodeInputRef}
            returnKeyType="done"
          />
          <TouchableOpacity onPress={() => setShowAdminCode(!showAdminCode)} style={styles.eyeIcon}>
            <Ionicons name={showAdminCode ? "eye-off" : "eye"} size={20} color="#8892a6" />
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.button} onPress={handleAdminSignup}>
          <Text style={styles.buttonText}>Create Admin Account</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push("/auth/login")}>
          <Text style={styles.link}>Already have account? Login</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push("/auth/signup")}>
          <Text style={styles.studentLink}>Create Student Account</Text>
        </TouchableOpacity>
      </View>
    </View>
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
    fontSize: 26,
    fontWeight: "700",
    color: "#4DA3FF",
    textAlign: "center",
    marginBottom: 5,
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
  studentLink: {
    color: "#4DA3FF",
    textAlign: "center",
    marginTop: 10,
    fontWeight: "500",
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
