import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { subscribeToNotifications, markNotificationAsRead } from "../../services/firebaseService";

interface Notification {
  id: string;
  title: string;
  message: string;
  createdAt: any;
  read: boolean;
}

export default function Notifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribe: () => void;

    const setupNotifications = async () => {
      try {
        let currentUserName = "Student";
        const userData = await AsyncStorage.getItem("user");
        if (userData) {
          const user = JSON.parse(userData);
          currentUserName = user.name || "Student";
        }

        // Subscribe to real-time notifications for this user
        unsubscribe = subscribeToNotifications(currentUserName, (newNotifications) => {
          setNotifications(newNotifications);
          setLoading(false);
        });
      } catch (error) {
        console.log("Error setting up notifications:", error);
        setLoading(false);
      }
    };

    setupNotifications();

    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, []);

  const formatTime = (timestamp: any) => {
    if (!timestamp) return "Just now";
    
    const now = new Date();
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins} min ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    return date.toLocaleDateString();
  };

  const handleNotificationPress = async (notificationId: string) => {
    try {
      await markNotificationAsRead(notificationId);
      setNotifications(notifications.map(n => 
        n.id === notificationId ? { ...n, read: true } : n
      ));
    } catch (error) {
      console.log("Error marking notification as read:", error);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4DA3FF" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Notifications</Text>
      <Text style={styles.subtitle}>Updates from REUNITE system</Text>

      {notifications.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No notifications yet</Text>
        </View>
      ) : (
        notifications.map((item) => (
          <TouchableOpacity 
            key={item.id} 
            style={[styles.card, !item.read && styles.unreadCard]}
            onPress={() => handleNotificationPress(item.id)}
            activeOpacity={0.7}
          >
            <View style={styles.cardHeader}>
              <Text style={styles.heading}>{item.title}</Text>
              {!item.read && <View style={styles.unreadDot} />}
            </View>
            <Text style={styles.message}>{item.message}</Text>
            <Text style={styles.time}>{formatTime(item.createdAt)}</Text>
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B0F1A",
    padding: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#0B0F1A",
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: "#4DA3FF",
    marginTop: 40,
  },
  subtitle: {
    color: "#AAB4C8",
    marginBottom: 20,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 60,
  },
  emptyText: {
    color: "#AAB4C8",
    fontSize: 16,
  },
  card: {
    backgroundColor: "#121A2A",
    padding: 16,
    borderRadius: 14,
    marginBottom: 12,
  },
  unreadCard: {
    backgroundColor: "#1A2332",
    borderLeftWidth: 3,
    borderLeftColor: "#4DA3FF",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  heading: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
    flex: 1,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#4DA3FF",
    marginLeft: 8,
  },
  message: {
    color: "#AAB4C8",
    marginTop: 5,
  },
  time: {
    color: "#4DA3FF",
    marginTop: 8,
    fontSize: 12,
  },
});