import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useRouter } from "expo-router";
import { auth } from "../../firebase";
import { reload } from "firebase/auth";
import { sendVerificationEmail } from "../../services/firebaseService";

export default function VerifyEmailScreen() {
  const router = useRouter();

  const handleResend = async () => {
    try {
      await sendVerificationEmail();
      Alert.alert("Success", "Verification email resent. Check your inbox (and spam).");
    } catch (e: any) {
      Alert.alert("Error", e.message || "Failed to resend verification email");
    }
  };

  const handleCheck = async () => {
    try {
      if (!auth.currentUser) {
        Alert.alert("Error", "No authenticated user");
        return;
      }
      await reload(auth.currentUser);
      if (auth.currentUser.emailVerified) {
        Alert.alert("Verified", "Your email is verified. Redirecting...");
        router.replace("/(tabs)");
      } else {
        Alert.alert("Not Verified", "Email still not verified. Please check your inbox.");
      }
    } catch (e: any) {
      Alert.alert("Error", e.message || "Failed to check verification status");
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        <View style={styles.container}>
          <Text style={styles.title}>Verify Your Email</Text>
          <Text style={styles.message}>A verification link has been sent to your email address. Please click the link to verify your account.</Text>
          <TouchableOpacity style={styles.button} onPress={handleResend}>
            <Text style={styles.buttonText}>Resend Verification Email</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.button} onPress={handleCheck}>
            <Text style={styles.buttonText}>I have verified</Text>
          </TouchableOpacity>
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
    alignItems: "center",
    padding: 20,
  },
  title: {
    fontSize: 28,
    color: "#4DA3FF",
    marginBottom: 20,
    textAlign: "center",
  },
  message: {
    color: "#AAB4C8",
    fontSize: 16,
    textAlign: "center",
    marginBottom: 30,
  },
  button: {
    backgroundColor: "#4DA3FF",
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
    width: "80%",
    alignItems: "center",
  },
  buttonText: {
    color: "#fff",
    fontWeight: "600",
  },
});
