import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useState, useRef } from "react";
import { useRouter } from "expo-router";
import { sendPasswordReset } from "../../services/firebaseService";

export default function ForgotPassword() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const emailInputRef = useRef<TextInput>(null);

  const handleReset = async () => {
    if (!email) {
      Alert.alert("Error", "Please enter your email");
      return;
    }
    try {
      await sendPasswordReset(email.trim());
      Alert.alert("Success", "Password reset email sent. Check your inbox (and spam).");
      router.replace("/auth/login");
    } catch (e: any) {
      Alert.alert("Error", e.message || "Failed to send reset email");
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        <View style={styles.container}>
          <Text style={styles.title}>Reset Password</Text>
          <View style={styles.card}>
            <TextInput
              placeholder="Enter your email"
              placeholderTextColor="#8892a6"
              style={styles.input}
              autoCapitalize="none"
              keyboardType="email-address"
              onChangeText={setEmail}
              ref={emailInputRef}
              onSubmitEditing={handleReset}
            />
            <TouchableOpacity style={styles.button} onPress={handleReset}>
              <Text style={styles.buttonText}>Send Reset Link</Text>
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
    fontSize: 24,
    fontWeight: "700",
    color: "#fff",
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
  },
  buttonText: {
    color: "#fff",
    fontWeight: "600",
  },
});