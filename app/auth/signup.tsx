import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";

import {
  registerUser,
  sendVerificationEmail,
} from "../../services/firebaseService";

export default function Signup() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [rollNo, setRollNo] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const rollNoInputRef = useRef<TextInput>(null);
  const emailInputRef = useRef<TextInput>(null);
  const passwordInputRef = useRef<TextInput>(null);

  const handleSignup = async () => {
    if (!name || !rollNo || !email || !password) {
      Alert.alert("Error", "Please fill all fields");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      Alert.alert("Error", "Please enter a valid email address");
      return;
    }

    try {
      const userData = {
        name,
        rollNo,
        role: "student",
      };

      const user = await registerUser(email.trim(), password, userData);
      await sendVerificationEmail(user);

      Alert.alert(
        "Success",
        "Account created. Please verify your email."
      );

      router.replace("/auth/verify-email");
    } catch (error: any) {
      Alert.alert("Error", error.message || "Registration failed");
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.container}>
          <Text style={styles.title}>Create Student Account</Text>
          <Text style={styles.subtitle}>Register as student user</Text>

          <View style={styles.card}>
            <TextInput
              placeholder="Full Name"
              placeholderTextColor="#8892a6"
              style={styles.input}
              onChangeText={setName}
              returnKeyType="next"
              onSubmitEditing={() => rollNoInputRef.current?.focus()}
            />

            <TextInput
              placeholder="Roll No"
              placeholderTextColor="#8892a6"
              style={styles.input}
              onChangeText={setRollNo}
              ref={rollNoInputRef}
              returnKeyType="next"
              onSubmitEditing={() => emailInputRef.current?.focus()}
            />

            <TextInput
              placeholder="Email"
              placeholderTextColor="#8892a6"
              style={styles.input}
              onChangeText={setEmail}
              ref={emailInputRef}
              keyboardType="email-address"
              autoCapitalize="none"
              returnKeyType="next"
              onSubmitEditing={() => passwordInputRef.current?.focus()}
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

              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                style={styles.eyeIcon}
              >
                <Ionicons
                  name={showPassword ? "eye-off" : "eye"}
                  size={20}
                  color="#8892a6"
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.button} onPress={handleSignup}>
              <Text style={styles.buttonText}>Sign Up</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => router.push("/auth/login")}
            >
              <Text style={styles.link}>
                Already have account? Login
              </Text>
            </TouchableOpacity>
          </View>
        </View>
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
  button: {
    backgroundColor: "#4DA3FF",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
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
});