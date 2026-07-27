import { LinearGradient } from "expo-linear-gradient";
import { Animated } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { useEffect, useState, useRef } from "react";
import { Ionicons } from "@expo/vector-icons";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { getFoundItems, getLostItems } from "../../services/firebaseService";

export default function StudentDashboard() {
  const router = useRouter();
  const [userName, setUserName] = useState("Student");
  // Animation refs for AI card fade‑in and floating button pulse
  const aiFadeAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const [stats, setStats] = useState({
    lostItems: 0,
    foundItems: 0,
    activeClaims: 0,
    successRate: 0
  });
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [smartMatches, setSmartMatches] = useState<any[]>([]);

  useEffect(() => {
    loadUserData();
    loadDashboardData();
    
    Animated.timing(aiFadeAnim, {
      toValue: 1,
      duration: 1000,
      useNativeDriver: true,
    }).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        })
      ])
    ).start();

    // Add interval for real-time updates
    const interval = setInterval(() => {
      loadDashboardData();
    }, 5000); // Refresh every 5 seconds

    return () => clearInterval(interval);
  }, []);

  const loadUserData = async () => {
    try {
      const userData = await AsyncStorage.getItem("user");
      if (userData) {
        const user = JSON.parse(userData);
        setUserName(user.name || "Student");
      }
    } catch (error) {
      console.log("Error loading user data:", error);
    }
  };

  const loadDashboardData = async () => {
    try {
      // Fetch real-time data from Firebase
      const lostItems = await getLostItems();
      const foundItems = await getFoundItems();
      
      // Filter out matched items (approved claims)
      const activeLostItems = lostItems.filter((item: any) => item.status !== 'matched');
      const activeFoundItems = foundItems; // Found items remain active even after match
      
      // Calculate statistics based on active items only
      const lostCount = activeLostItems.length;
      const foundCount = activeFoundItems.length;
      const activeClaims = lostItems.filter((item: any) => item.status === 'pending').length;
      const successRate = foundCount > 0 ? Math.round((foundCount / (lostCount + foundCount)) * 100) : 0;
      
      // Update stats
      setStats({
        lostItems: lostCount,
        foundItems: foundCount,
        activeClaims: activeClaims,
        successRate: successRate
      });
      
      // Create recent activity from latest items with better timestamps
      const allItems = [
        ...activeLostItems.map((item: any) => ({ ...item, itemType: 'lost' })),
        ...activeFoundItems.map((item: any) => ({ ...item, itemType: 'found' }))
      ];
      
      // Sort by creation time (newest first)
      const sortedItems = allItems.sort((a, b) => {
        const timeA = new Date(a.createdAt || a.timestamp || 0).getTime();
        const timeB = new Date(b.createdAt || b.timestamp || 0).getTime();
        return timeB - timeA;
      });
      
      // Generate comprehensive activity from recent items and matches
      const activity: any[] = [];
      
      // Add recent submissions
      sortedItems.slice(0, 3).forEach((item: any) => {
        const now = new Date();
        const itemTime = new Date(item.createdAt || item.timestamp || now);
        const timeDiff = now.getTime() - itemTime.getTime();
        const minutesAgo = Math.floor(timeDiff / (1000 * 60));
        const hoursAgo = Math.floor(timeDiff / (1000 * 60 * 60));
        const daysAgo = Math.floor(hoursAgo / 24);
        
        let timeText = 'Just now';
        if (daysAgo > 0) {
          timeText = `${daysAgo} day${daysAgo > 1 ? 's' : ''} ago`;
        } else if (hoursAgo > 0) {
          timeText = `${hoursAgo} hour${hoursAgo > 1 ? 's' : ''} ago`;
        } else if (minutesAgo > 0) {
          timeText = `${minutesAgo} minute${minutesAgo > 1 ? 's' : ''} ago`;
        } else {
          // For items less than 1 minute old, show seconds
          const secondsAgo = Math.floor(timeDiff / 1000);
          if (secondsAgo > 0) {
            timeText = `${secondsAgo} second${secondsAgo > 1 ? 's' : ''} ago`;
          } else {
            timeText = 'Just now';
          }
        }
        
        if (item.itemType === 'lost') {
          activity.push({
            type: 'report',
            title: 'Lost Item Reported',
            desc: `${item.itemName} reported as missing from ${item.location}`,
            time: timeText,
            color: '#FF9800'
          });
        } else {
          activity.push({
            type: 'found',
            title: 'Found Item Submitted',
            desc: `${item.itemName} found near ${item.location}`,
            time: timeText,
            color: '#4CAF50'
          });
        }
      });
      
      // Add status change activities
      lostItems.forEach((item: any) => {
        if (item.status === 'matched') {
          activity.push({
            type: 'match',
            title: 'Item Matched',
            desc: `${item.itemName} has been matched with a found item`,
            time: 'Recently',
            color: '#4DA3FF'
          });
        } else if (item.status === 'under_review') {
          activity.push({
            type: 'review',
            title: 'Report Under Review',
            desc: `${item.itemName} report is being processed`,
            time: 'Recently',
            color: '#9C27B0'
          });
        }
      });
      
      // Generate smart matches between lost and found items (using active items only)
      const matches = generateSmartMatches(activeLostItems, activeFoundItems);
      
      // Add smart match activities
      matches.slice(0, 2).forEach((match: any) => {
        activity.push({
          type: 'smart_match',
          title: 'Smart Match Found',
          desc: `${match.title} may match your lost item`,
          time: 'Just now',
          color: '#4DA3FF'
        });
      });
      
      // Sort by time and take top 5
      const sortedActivity = activity.sort((a, b) => {
        const timeOrder: { [key: string]: number } = { 'Just now': 0, 'Recently': 1 };
        return (timeOrder[a.time] || 999) - (timeOrder[b.time] || 999);
      }).slice(0, 5);
      
      setRecentActivity(sortedActivity);
      setSmartMatches(matches);
      
    } catch (error) {
      console.log("Error loading dashboard data:", error);
    }
  };

  const generateSmartMatches = (lostItems: any[], foundItems: any[]) => {
    const matches: any[] = [];
    
    foundItems.forEach((foundItem: any) => {
      lostItems.forEach((lostItem: any) => {
        const matchScore = calculateMatchScore(lostItem, foundItem);
        if (matchScore > 50) { // Only show matches with 50%+ similarity
          matches.push({
            lostItem,
            foundItem,
            score: matchScore,
            title: foundItem.itemName,
            desc: `${foundItem.category}, found near ${foundItem.location}`,
            icon: getCategoryIcon(foundItem.category)
          });
        }
      });
    });
    
    // Sort by match score and return top 3
    return matches.sort((a, b) => b.score - a.score).slice(0, 3);
  };

  const calculateMatchScore = (lostItem: any, foundItem: any): number => {
    let score = 0;
    
    // Category match (40 points)
    if (lostItem.category === foundItem.category) {
      score += 40;
    }
    
    // Location similarity (30 points)
    if (lostItem.location && foundItem.location) {
      const lostLocation = lostItem.location.toLowerCase();
      const foundLocation = foundItem.location.toLowerCase();
      if (lostLocation.includes(foundLocation) || foundLocation.includes(lostLocation)) {
        score += 30;
      } else if (lostLocation.split(' ').some((word: string) => foundLocation.includes(word))) {
        score += 15;
      }
    }
    
    // Description similarity (20 points)
    if (lostItem.description && foundItem.description) {
      const lostDesc = lostItem.description.toLowerCase();
      const foundDesc = foundItem.description.toLowerCase();
      const commonWords = lostDesc.split(' ').filter((word: string) => 
        word.length > 3 && foundDesc.includes(word)
      ).length;
      score += Math.min(commonWords * 5, 20);
    }
    
    // Name similarity (10 points)
    if (lostItem.itemName && foundItem.itemName) {
      const lostName = lostItem.itemName.toLowerCase();
      const foundName = foundItem.itemName.toLowerCase();
      if (lostName === foundName) {
        score += 10;
      } else if (lostName.includes(foundName) || foundName.includes(lostName)) {
        score += 5;
      }
    }
    
    return Math.min(score, 100);
  };

  const getCategoryIcon = (category: string): string => {
    const icons: { [key: string]: string } = {
      'Electronics': 'phone-portrait-outline',
      'Documents': 'document-text-outline',
      'Jewelry': 'diamond-outline',
      'Clothing': 'shirt-outline',
      'Wallet': 'wallet-outline',
      'Others': 'cube-outline'
    };
    return icons[category] || 'cube-outline';
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#0B0F1A" }}>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>

        {/* HERO SECTION */}
      <View style={styles.heroSection}>
        <View style={styles.welcomeContainer}>
          <Text style={styles.greeting}>Welcome back,</Text>
          <Text style={styles.userName}>{userName}!</Text>
          <Text style={styles.timeText}>Ready to find what you've lost?</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <TouchableOpacity 
            style={[styles.messageIconBtn, { backgroundColor: '#4DA3FF' }]} 
            onPress={() => router.push("/chatbot")}
          >
            <Ionicons name="sparkles" size={20} color="#fff" />
          </TouchableOpacity>

          <View style={styles.statusBadge}>
            <Text style={styles.statusText}>Active</Text>
          </View>
        </View>
      </View>

      {/* PREMIUM AI ASSISTANT CARD */}
      <Animated.View style={[styles.aiCardContainer, { opacity: aiFadeAnim }] } >
        <LinearGradient
          colors={['#3B0A6B', '#0B0F1A']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.aiCard}
        >
          <Ionicons name="sparkles" size={36} color="#fff" />
          <Text style={styles.aiCardTitle}>AI Assistant</Text>
          <Text style={styles.aiCardSubtitle}>Get instant help, suggestions and more</Text>
          <TouchableOpacity style={styles.aiCardButton} onPress={() => router.push('/ai-assistant')} >
            <Text style={styles.aiCardButtonText}>Try Now</Text>
          </TouchableOpacity>
        </LinearGradient>
      </Animated.View>

      {/* QUICK STATS */}
      <View style={styles.statsContainer}>
        <Text style={styles.sectionTitle}>Your Overview</Text>
        <View style={styles.statsGrid}>
          <View style={[styles.statCard, { borderLeftColor: "#4CAF50" }]}>
            <View style={styles.statHeader}>
              <Ionicons name="cube-outline" size={20} color="#4CAF50" />
              <Text style={styles.statTrend}>+2</Text>
            </View>
            <Text style={styles.statNumber}>{stats.lostItems}</Text>
            <Text style={styles.statLabel}>Lost Items</Text>
          </View>

          <View style={[styles.statCard, { borderLeftColor: "#4DA3FF" }]}>
            <View style={styles.statHeader}>
              <Ionicons name="checkmark-circle-outline" size={20} color="#4DA3FF" />
              <Text style={styles.statTrend}>+1</Text>
            </View>
            <Text style={styles.statNumber}>{stats.foundItems}</Text>
            <Text style={styles.statLabel}>Found Items</Text>
          </View>

          <View style={[styles.statCard, { borderLeftColor: "#FF9800" }]}>
            <View style={styles.statHeader}>
              <Ionicons name="time-outline" size={20} color="#FF9800" />
              <Text style={styles.statTrend}>{stats.activeClaims}</Text>
            </View>
            <Text style={styles.statNumber}>{stats.activeClaims}</Text>
            <Text style={styles.statLabel}>Active Claims</Text>
          </View>

          <View style={[styles.statCard, { borderLeftColor: "#9C27B0" }]}>
            <View style={styles.statHeader}>
              <Ionicons name="trending-up-outline" size={20} color="#9C27B0" />
              <Text style={styles.statTrend}>+5%</Text>
            </View>
            <Text style={styles.statNumber}>{stats.successRate}%</Text>
            <Text style={styles.statLabel}>Success Rate</Text>
          </View>
        </View>
      </View>

      {/* SMART RECOMMENDATIONS */}
      <View style={styles.recommendationContainer}>
        <Text style={styles.sectionTitle}>Smart Matches</Text>
        {smartMatches.length > 0 ? (
          smartMatches.map((match, index) => (
            <View key={index} style={styles.recommendationCard}>
              <View style={styles.recommendationHeader}>
                <View style={styles.itemIcon}>
                  <Ionicons name={match.icon} size={24} color="#4DA3FF" />
                </View>
                <View style={styles.recommendationInfo}>
                  <Text style={styles.recommendationTitle}>{match.title}</Text>
                  <Text style={styles.recommendationDesc}>{match.desc}</Text>
                  <Text style={styles.matchPercentage}>{match.score}% Match</Text>
                </View>
                <TouchableOpacity style={styles.matchButton} onPress={() => router.push("/(tabs)/matches")}>
                  <Ionicons name="arrow-forward" size={20} color="#fff" />
                </TouchableOpacity>
              </View>
            </View>
          ))
        ) : (
          <View style={styles.recommendationCard}>
            <View style={styles.recommendationHeader}>
              <View style={styles.itemIcon}>
                <Ionicons name="search-outline" size={24} color="#8892A6" />
              </View>
              <View style={styles.recommendationInfo}>
                <Text style={styles.recommendationTitle}>No Smart Matches</Text>
                <Text style={styles.recommendationDesc}>Submit more items to find matches</Text>
                <Text style={styles.matchPercentage}>0% Match</Text>
              </View>
              <TouchableOpacity style={styles.matchButton} disabled>
                <Ionicons name="arrow-forward" size={20} color="#8892A6" />
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      {/* ACTIVITY FEED */}
      <View style={styles.activityContainer}>
        <Text style={styles.sectionTitle}>Recent Activity</Text>
        <View style={styles.activityList}>
          {recentActivity.length > 0 ? (
            recentActivity.map((activity, index) => (
              <View key={index} style={styles.activityItem}>
                <View style={[styles.activityDot, { backgroundColor: activity.color }]} />
                <View style={styles.activityContent}>
                  <Text style={styles.activityTitle}>{activity.title}</Text>
                  <Text style={styles.activityDesc}>{activity.desc}</Text>
                  <Text style={styles.activityTime}>{activity.time}</Text>
                </View>
              </View>
            ))
          ) : (
            <View style={styles.activityItem}>
              <View style={[styles.activityDot, { backgroundColor: "#8892A6" }]} />
              <View style={styles.activityContent}>
                <Text style={styles.activityTitle}>No Recent Activity</Text>
                <Text style={styles.activityDesc}>Start by reporting or finding items</Text>
                <Text style={styles.activityTime}>Just now</Text>
              </View>
            </View>
          )}
        </View>
      </View>

      {/* QUICK ACTIONS */}
      <View style={styles.actionsContainer}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionGrid}>
          <TouchableOpacity style={styles.actionCard} onPress={() => router.push("/report-lost")}>
            <View style={styles.actionIcon}>
              <Ionicons name="add-circle-outline" size={28} color="#4DA3FF" />
            </View>
            <Text style={styles.actionTitle}>Report Lost</Text>
            <Text style={styles.actionDesc}>File a new report</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionCard} onPress={() => router.push("/(tabs)/found")}>
            <View style={styles.actionIcon}>
              <Ionicons name="search-outline" size={28} color="#4CAF50" />
            </View>
            <Text style={styles.actionTitle}>Browse Found</Text>
            <Text style={styles.actionDesc}>Search items</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionCard} onPress={() => router.push("/notifications")}>
            <View style={styles.actionIcon}>
              <Ionicons name="notifications-outline" size={28} color="#FF9800" />
            </View>
            <Text style={styles.actionTitle}>Notifications</Text>
            <Text style={styles.actionDesc}>3 new updates</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionCard} onPress={() => router.push("/(tabs)/matches")}>
            <View style={styles.actionIcon}>
              <Ionicons name="bar-chart-outline" size={28} color="#9C27B0" />
            </View>
            <Text style={styles.actionTitle}>Matches</Text>
            <Text style={styles.actionDesc}>View insights</Text>
          </TouchableOpacity>
        </View>
      </View>

      </ScrollView>
      
      {/* FLOATING AI BUTTON */}
      <Animated.View style={[styles.floatingAiBtn, { transform: [{ scale: pulseAnim }] }]} >
        <TouchableOpacity onPress={() => router.push('/ai-assistant')} style={styles.floatingAiBtnInner}>
          <Ionicons name="sparkles" size={28} color="#fff" />
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B0F1A",
    padding: 20,
  },

  // HERO SECTION
  heroSection: {
    flexDirection: "column",
    alignItems: "center",
    marginTop: 10,
    marginBottom: 20,
  },
  welcomeContainer: {
    alignItems: "center",
    marginBottom: 16,
  },
  greeting: {
    fontSize: 22,
    color: "#AAB4C8",
    marginBottom: 4,
  },
  userName: {
    fontSize: 28,
    fontWeight: "700",
    color: "#fff",
    marginBottom: 8,
  },
  timeText: {
    fontSize: 14,
    color: "#8892A6",
    marginTop: 4,
  },
  statusBadge: {
    backgroundColor: "#4CAF50",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  messageIconBtn: {
    backgroundColor: "#121A2A",
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },

  // SECTION TITLES
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#fff",
    marginBottom: 16,
  },

  // QUICK STATS
  statsContainer: {
    marginBottom: 24,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  statCard: {
    width: "48%",
    backgroundColor: "#121A2A",
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderLeftWidth: 3,
  },
  statHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  statTrend: {
    fontSize: 12,
    fontWeight: "600",
    color: "#4CAF50",
  },
  statNumber: {
    fontSize: 24,
    fontWeight: "800",
    color: "#fff",
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: "#AAB4C8",
  },

  // SMART RECOMMENDATIONS
  recommendationContainer: {
    marginBottom: 24,
  },
  recommendationCard: {
    backgroundColor: "#121A2A",
    padding: 16,
    borderRadius: 12,
  },
  recommendationHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  itemIcon: {
    width: 48,
    height: 48,
    backgroundColor: "#0F1624",
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  recommendationInfo: {
    flex: 1,
  },
  recommendationTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
    marginBottom: 2,
  },
  recommendationDesc: {
    fontSize: 12,
    color: "#AAB4C8",
    marginBottom: 4,
  },
  matchPercentage: {
    fontSize: 12,
    fontWeight: "600",
    color: "#4CAF50",
  },
  matchButton: {
    backgroundColor: "#4DA3FF",
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },

  // ACTIVITY FEED
  activityContainer: {
    marginBottom: 24,
  },
  activityList: {
    backgroundColor: "#121A2A",
    borderRadius: 12,
    padding: 4,
  },
  activityItem: {
    flexDirection: "row",
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#0F1624",
  },
  activityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 6,
    marginRight: 12,
  },
  activityContent: {
    flex: 1,
  },
  activityTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#fff",
    marginBottom: 2,
  },
  activityDesc: {
    fontSize: 12,
    color: "#AAB4C8",
    marginBottom: 2,
  },
  activityTime: {
    fontSize: 11,
    color: "#8892A6",
  },

  // QUICK ACTIONS
  actionsContainer: {
    marginBottom: 24,
  },
  actionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  actionCard: {
    width: "48%",
    backgroundColor: "#121A2A",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 12,
  },
  actionIcon: {
    width: 56,
    height: 56,
    backgroundColor: "#0F1624",
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#fff",
    marginBottom: 2,
    textAlign: "center",
  },
  actionDesc: {
    fontSize: 11,
    color: "#AAB4C8",
    textAlign: "center",
  },
  // PREMIUM AI CARD & FLOATING BUTTON STYLES
  aiCardContainer: {
    marginTop: 20,
    alignItems: "center",
  },
  aiCard: {
    width: "100%",
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
    backgroundColor: "transparent",
  },
  aiCardTitle: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "700",
    marginTop: 12,
  },
  aiCardSubtitle: {
    color: "#AAB4C8",
    fontSize: 14,
    textAlign: "center",
    marginVertical: 8,
  },
  aiCardButton: {
    marginTop: 12,
    backgroundColor: "#4DA3FF",
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 20,
  },
  aiCardButtonText: {
    color: "#fff",
    fontWeight: "600",
  },
  floatingAiBtn: {
    position: "absolute",
    bottom: 30,
    right: 20,
    elevation: 6,
  },
  floatingAiBtnInner: {
    backgroundColor: "#4DA3FF",
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
  },
});