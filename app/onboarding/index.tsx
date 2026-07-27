import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { Dimensions, FlatList, StyleSheet, Text, TouchableOpacity, View } from "react-native";

const { width } = Dimensions.get("window");

const DATA = [
  {
    id: "1",
    title: "Report Lost Items Easily",
    desc: "Quickly report lost items with details and images in seconds.",
  },
  {
    id: "2",
    title: "Smart Matching System",
    desc: "System automatically matches lost and found items.",
  },
  {
    id: "3",
    title: "Secure Verification",
    desc: "Only real owners can claim items safely.",
  },
];

export default function Onboarding() {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const ref = useRef<any>(null);

  const next = () => {
    if (index < DATA.length - 1) {
      ref.current.scrollToIndex({ index: index + 1 });
    } else {
      router.replace("/auth/login");
    }
  };

  const onScroll = (e: any) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / width);
    if (i >= 0 && i < DATA.length) {
      setIndex(i);
    }
  };

  return (
    <View style={styles.container}>

      <FlatList
        ref={ref}
        data={DATA}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        renderItem={({ item }) => (
          <View style={styles.slide}>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.desc}>{item.desc}</Text>
          </View>
        )}
        keyExtractor={(item) => item.id}
      />

      {/* DOTS */}
      <View style={styles.dots}>
        {DATA.map((_, i) => (
          <View key={i} style={[styles.dot, index === i && styles.activeDot]} />
        ))}
      </View>

      {/* BUTTON */}
      <TouchableOpacity style={styles.btn} onPress={next}>
        <Text style={styles.btnText}>
          {index === DATA.length - 1 ? "Get Started" : "Next"}
        </Text>
      </TouchableOpacity>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B0F1A",
  },
  slide: {
    width,
    justifyContent: "center",
    alignItems: "center",
    padding: 30,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#4DA3FF",
    textAlign: "center",
    marginBottom: 10,
  },
  desc: {
    color: "#AAB4C8",
    textAlign: "center",
    fontSize: 14,
  },
  dots: {
    flexDirection: "row",
    justifyContent: "center",
    marginBottom: 20,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#2A3550",
    marginHorizontal: 4,
  },
  activeDot: {
    backgroundColor: "#4DA3FF",
    width: 18,
  },
  btn: {
    backgroundColor: "#4DA3FF",
    margin: 20,
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  btnText: {
    color: "#fff",
    fontWeight: "600",
  },
});