
import React, { useState, useRef } from "react";
import {
  View,
  StyleSheet,
  SafeAreaView,
  Text,
  Alert,
  ActivityIndicator,
  TouchableOpacity,
  StatusBar,
  Platform,
  TextInput,
  FlatList,
  Keyboard,
} from "react-native";

import MapView, { Marker, UrlTile } from "react-native-maps";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Icon from "react-native-vector-icons/MaterialIcons";

import { BASE_URL } from "../../config/api";
import colors from "../utils/colors";

const PRIMARY_COLOR = colors?.primary || "#4F46E5";

const DEFAULT_REGION = {
  latitude: 33.6844,
  longitude: 73.0479,
  latitudeDelta: 0.05,
  longitudeDelta: 0.05,
};

const MapScreen = ({ navigation, route }) => {
  const mapRef = useRef(null);

  const userId = route.params?.userId;

  const [region, setRegion] = useState(DEFAULT_REGION);

  const [marker, setMarker] = useState({
    latitude: 33.6844,
    longitude: 73.0479,
  });

  const [loading, setLoading] = useState(false);

  // Search states
  const [searchText, setSearchText] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);

  // Search locations using OpenStreetMap Nominatim
  const searchLocation = async (text) => {
    setSearchText(text);

    if (!text.trim() || text.trim().length < 3) {
      setSuggestions([]);
      return;
    }

    try {
      setSearching(true);

      const url =
        `https://nominatim.openstreetmap.org/search?` +
        `q=${encodeURIComponent(text.trim())}` +
        `&format=jsonv2&addressdetails=1&limit=7`;

      const response = await fetch(url, {
        method: "GET",
        headers: {
          Accept: "application/json",
          "User-Agent": "HouseOfTutorApp/1.0",
        },
      });

      if (!response.ok) {
        throw new Error("Unable to search location");
      }

      const data = await response.json();

      setSuggestions(data || []);
    } catch (error) {
      console.log("LOCATION SEARCH ERROR:", error);
      setSuggestions([]);
    } finally {
      setSearching(false);
    }
  };

  // Select searched location
  const selectLocation = (item) => {
    const latitude = parseFloat(item.lat);
    const longitude = parseFloat(item.lon);

    if (isNaN(latitude) || isNaN(longitude)) {
      Alert.alert("Error", "Invalid location coordinates");
      return;
    }

    const newRegion = {
      latitude,
      longitude,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    };

    setMarker({
      latitude,
      longitude,
    });

    setRegion(newRegion);

    mapRef.current?.animateToRegion(newRegion, 1000);

    setSearchText(item.display_name || "");
    setSuggestions([]);

    Keyboard.dismiss();
  };

  // Manually select location on map
  const handleMapPress = (event) => {
    const { coordinate } = event.nativeEvent;

    setMarker({
      latitude: coordinate.latitude,
      longitude: coordinate.longitude,
    });
  };

  // Confirm and save location
  const handleSubmit = async () => {
    try {
      setLoading(true);

      const userIdSafe = userId;

      console.log("UserId:", userIdSafe);
      console.log("Marker:", marker);

      if (!userIdSafe) {
        Alert.alert("Error", "UserId not received from signup");
        return;
      }

      await AsyncStorage.setItem(
        "latitude",
        marker.latitude.toString()
      );

      await AsyncStorage.setItem(
        "longitude",
        marker.longitude.toString()
      );

      console.log(
        "Saved Lat/Lng:",
        marker.latitude,
        marker.longitude
      );

      const response = await fetch(
        `${BASE_URL}/Auth/update-location`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            userId: userIdSafe,
            latitude: marker.latitude,
            longitude: marker.longitude,
          }),
        }
      );

      const data = await response.json();

      if (response.ok) {
        Alert.alert(
          "Success",
          `Location saved successfully!\n\n${data.address || ""}`,
          [
            {
              text: "OK",
              onPress: () => navigation.replace("Login"),
            },
          ]
        );
      } else {
        Alert.alert(
          "Warning",
          data.message || "Saved locally but server failed"
        );
      }
    } catch (error) {
      console.log("SUBMIT LOCATION ERROR:", error);
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  // Render search suggestion
  const renderSuggestion = ({ item }) => {
    return (
      <TouchableOpacity
        style={styles.suggestionItem}
        onPress={() => selectLocation(item)}
        activeOpacity={0.7}
      >
        <View style={styles.suggestionIcon}>
          <Icon
            name="location-on"
            size={22}
            color={PRIMARY_COLOR}
          />
        </View>

        <View style={styles.suggestionTextContainer}>
          <Text
            style={styles.suggestionTitle}
            numberOfLines={1}
          >
            {item.name || item.display_name?.split(",")[0]}
          </Text>

          <Text
            style={styles.suggestionAddress}
            numberOfLines={2}
          >
            {item.display_name}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#FFFFFF"
      />

      {/* Header */}
      <View style={styles.headerCard}>
        <View style={styles.headerTextRow}>
          <View style={styles.headerIconCircle}>
            <Icon
              name="my-location"
              size={20}
              color={PRIMARY_COLOR}
            />
          </View>

          <View style={styles.headerTextContainer}>
            <Text style={styles.title}>
              Select Your Location
            </Text>

            <Text style={styles.subtitle}>
              Search your area or tap on the map to select your location
            </Text>
          </View>
        </View>

        {/* Search Input */}
        <View style={styles.searchContainer}>
          <Icon
            name="search"
            size={23}
            color="#64748B"
          />

          <TextInput
            style={styles.searchInput}
            placeholder="Search city, area, street..."
            placeholderTextColor="#94A3B8"
            value={searchText}
            onChangeText={searchLocation}
            autoCorrect={false}
            returnKeyType="search"
          />

          {searching ? (
            <ActivityIndicator
              size="small"
              color={PRIMARY_COLOR}
            />
          ) : searchText.length > 0 ? (
            <TouchableOpacity
              onPress={() => {
                setSearchText("");
                setSuggestions([]);
                Keyboard.dismiss();
              }}
            >
              <Icon
                name="close"
                size={22}
                color="#64748B"
              />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Search Suggestions */}
        {suggestions.length > 0 && (
          <View style={styles.suggestionsContainer}>
            <FlatList
              data={suggestions}
              keyExtractor={(item) => item.place_id.toString()}
              renderItem={renderSuggestion}
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled
              style={styles.suggestionsList}
            />
          </View>
        )}
      </View>

      {/* Map */}
      <View style={styles.mapContainer}>
        <MapView
          ref={mapRef}
          style={styles.map}
          initialRegion={DEFAULT_REGION}
          onPress={handleMapPress}
          showsUserLocation={false}
        >
          <UrlTile
            urlTemplate="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            maximumZ={19}
            tileSize={256}
          />

          <Marker coordinate={marker}>
            <View style={styles.customMarkerContainer}>
              <View style={styles.markerBadge}>
                <Icon
                  name="location-on"
                  size={28}
                  color="#EF4444"
                />
              </View>

              <View style={styles.markerPinPulse} />
            </View>
          </Marker>
        </MapView>

        {/* Map Instruction */}
        <View style={styles.instructionBadge}>
          <Icon
            name="touch-app"
            size={16}
            color="#475569"
          />

          <Text style={styles.instructionText}>
            Tap anywhere to update marker location
          </Text>
        </View>
      </View>

      {/* Bottom Card */}
      <View style={styles.bottomCard}>
        {/* Coordinates */}
        <View style={styles.coordsRow}>
          <View style={styles.coordChip}>
            <Text style={styles.coordLabel}>LAT</Text>

            <Text style={styles.coordValue}>
              {marker.latitude.toFixed(6)}
            </Text>
          </View>

          <View style={styles.coordChip}>
            <Text style={styles.coordLabel}>LNG</Text>

            <Text style={styles.coordValue}>
              {marker.longitude.toFixed(6)}
            </Text>
          </View>
        </View>

        {/* Confirm Button */}
        <TouchableOpacity
          style={[
            styles.confirmBtn,
            loading && styles.confirmBtnDisabled,
          ]}
          onPress={handleSubmit}
          activeOpacity={0.85}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator
              size="small"
              color="#FFFFFF"
            />
          ) : (
            <>
              <Icon
                name="check-circle-outline"
                size={20}
                color="#FFFFFF"
              />

              <Text style={styles.confirmBtnText}>
                Confirm Location
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

export default MapScreen;

// Styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },

  // Header
  headerCard: {
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
    zIndex: 10,
    elevation: 5,
  },

  headerTextRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 14,
  },

  headerTextContainer: {
    flex: 1,
  },

  headerIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#EEF2FF",
    borderWidth: 1,
    borderColor: "#C7D2FE",
    alignItems: "center",
    justifyContent: "center",
  },

  title: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0F172A",
    letterSpacing: -0.3,
  },

  subtitle: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
  },

  // Search
  searchContainer: {
    height: 48,
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  searchInput: {
    flex: 1,
    height: 48,
    fontSize: 14,
    color: "#0F172A",
  },

  suggestionsContainer: {
    marginTop: 8,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    maxHeight: 220,
    overflow: "hidden",
  },

  suggestionsList: {
    maxHeight: 220,
  },

  suggestionItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },

  suggestionIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#EEF2FF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },

  suggestionTextContainer: {
    flex: 1,
  },

  suggestionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0F172A",
  },

  suggestionAddress: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 3,
  },

  // Map
  mapContainer: {
    flex: 1,
    position: "relative",
  },

  map: {
    flex: 1,
  },

  customMarkerContainer: {
    alignItems: "center",
    justifyContent: "center",
  },

  markerBadge: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 4,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 5,
  },

  markerPinPulse: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#EF4444",
    marginTop: 2,
  },

  // Instruction
  instructionBadge: {
    position: "absolute",
    top: 14,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.92)",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    elevation: 3,
  },

  instructionText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#334155",
  },

  // Bottom Card
  bottomCard: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: Platform.OS === "ios" ? 20 : 16,
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    elevation: 8,
  },

  coordsRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 14,
  },

  coordChip: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#F8FAFC",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },

  coordLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#64748B",
  },

  coordValue: {
    fontSize: 12,
    fontWeight: "700",
    color: PRIMARY_COLOR,
  },

  // Confirm Button
  confirmBtn: {
    backgroundColor: PRIMARY_COLOR,
    borderRadius: 12,
    height: 50,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    elevation: 4,
  },

  confirmBtnDisabled: {
    opacity: 0.7,
  },

  confirmBtnText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
});
















































// import React, { useState } from "react";
// import {
//   View,
//   StyleSheet,
//   SafeAreaView,
//   Text,
//   Alert,
//   ActivityIndicator,
//   TouchableOpacity,
//   StatusBar,
//   Platform,
// } from "react-native";
// import MapView, { Marker, UrlTile } from "react-native-maps";
// import AsyncStorage from "@react-native-async-storage/async-storage";
// import Icon from "react-native-vector-icons/MaterialIcons";
// import { BASE_URL } from "../../config/api";
// import colors from "../utils/colors";

// const PRIMARY_COLOR = colors?.primary || "#4F46E5";

// const MapScreen = ({ navigation, route }) => {
//   const userId = route.params?.userId;

//   const [region] = useState({
//     latitude: 33.6844,
//     longitude: 73.0479,
//     latitudeDelta: 0.05,
//     longitudeDelta: 0.05,
//   });

//   const [marker, setMarker] = useState({
//     latitude: 33.6844,
//     longitude: 73.0479,
//   });

//   const [loading, setLoading] = useState(false);

//   const handleMapPress = (event) => {
//     const { coordinate } = event.nativeEvent;
//     setMarker(coordinate);
//   };

//   const handleSubmit = async () => {
//     try {
//       setLoading(true);

//       const userIdSafe = route?.params?.userId;

//       console.log("UserId:", userIdSafe);
//       console.log("Marker:", marker);

//       await AsyncStorage.setItem("latitude", marker.latitude.toString());
//       await AsyncStorage.setItem("longitude", marker.longitude.toString());

//       console.log("Saved Lat/Lng:", marker.latitude, marker.longitude);

//       if (!userIdSafe) {
//         Alert.alert("Error", "UserId not received from signup");
//         return;
//       }

//       // API call (unchanged logic)
//       const response = await fetch(`${BASE_URL}/Auth/update-location`, {
//         method: "POST",
//         headers: {
//           "Content-Type": "application/json",
//         },
//         body: JSON.stringify({
//           userId: userIdSafe,
//           latitude: marker.latitude,
//           longitude: marker.longitude,
//         }),
//       });

//       const data = await response.json();

//       if (response.ok) {
//         Alert.alert(
//           "Success",
//           `Location saved successfully!\n\n${data.address || ""}`,
//           [
//             {
//               text: "OK",
//               onPress: () => navigation.replace("Login"),
//             },
//           ]
//         );
//       } else {
//         Alert.alert("Warning", data.message || "Saved locally but server failed");
//       }
//     } catch (error) {
//       console.log("ERROR:", error);
//       Alert.alert("Error", error.message);
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <SafeAreaView style={styles.container}>
//       <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

//       {/* Floating Header Surface */}
//       <View style={styles.headerCard}>
//         <View style={styles.headerTextRow}>
//           <View style={styles.headerIconCircle}>
//             <Icon name="my-location" size={20} color={PRIMARY_COLOR} />
//           </View>
//           <View>
//             <Text style={styles.title}>Select Your Location</Text>
//             <Text style={styles.subtitle}>
//               Tap on the map to drop pin at your home or tutor center
//             </Text>
//           </View>
//         </View>
//       </View>

//       {/* Full Area Interactive Map */}
//       <View style={styles.mapContainer}>
//         <MapView
//           style={styles.map}
//           initialRegion={region}
//           onPress={handleMapPress}
//           showsUserLocation={false}
//         >
//           <UrlTile
//             urlTemplate="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
//             maximumZ={19}
//           />

//           <Marker coordinate={marker}>
//             <View style={styles.customMarkerContainer}>
//               <View style={styles.markerBadge}>
//                 <Icon name="location-on" size={28} color="#EF4444" />
//               </View>
//               <View style={styles.markerPinPulse} />
//             </View>
//           </Marker>
//         </MapView>

//         {/* Dynamic Instruction Badge */}
//         <View style={styles.instructionBadge}>
//           <Icon name="touch-app" size={16} color="#475569" />
//           <Text style={styles.instructionText}>
//             Tap anywhere to update marker location
//           </Text>
//         </View>
//       </View>

//       {/* Bottom Action Sheet Card */}
//       <View style={styles.bottomCard}>
//         {/* Selected Coordinates Chip Row */}
//         <View style={styles.coordsRow}>
//           <View style={styles.coordChip}>
//             <Text style={styles.coordLabel}>LAT</Text>
//             <Text style={styles.coordValue}>
//               {marker.latitude.toFixed(4)}
//             </Text>
//           </View>
//           <View style={styles.coordChip}>
//             <Text style={styles.coordLabel}>LNG</Text>
//             <Text style={styles.coordValue}>
//               {marker.longitude.toFixed(4)}
//             </Text>
//           </View>
//         </View>

//         {/* Action Button */}
//         <TouchableOpacity
//           style={[styles.confirmBtn, loading && styles.confirmBtnDisabled]}
//           onPress={handleSubmit}
//           activeOpacity={0.85}
//           disabled={loading}
//         >
//           {loading ? (
//             <ActivityIndicator size="small" color="#FFFFFF" />
//           ) : (
//             <>
//               <Icon name="check-circle-outline" size={20} color="#FFFFFF" />
//               <Text style={styles.confirmBtnText}>Confirm Location</Text>
//             </>
//           )}
//         </TouchableOpacity>
//       </View>
//     </SafeAreaView>
//   );
// };

// export default MapScreen;

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: "#F8FAFC",
//   },

//   // Header Card
//   headerCard: {
//     backgroundColor: "#FFFFFF",
//     paddingHorizontal: 20,
//     paddingVertical: 14,
//     borderBottomWidth: 1,
//     borderBottomColor: "#E2E8F0",
//     shadowColor: "#0F172A",
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.04,
//     shadowRadius: 6,
//     zIndex: 10,
//     elevation: 3,
//   },
//   headerTextRow: {
//     flexDirection: "row",
//     alignItems: "center",
//     gap: 12,
//   },
//   headerIconCircle: {
//     width: 40,
//     height: 40,
//     borderRadius: 12,
//     backgroundColor: "#EEF2FF",
//     borderWidth: 1,
//     borderColor: "#C7D2FE",
//     alignItems: "center",
//     justifyContent: "center",
//   },
//   title: {
//     fontSize: 18,
//     fontWeight: "700",
//     color: "#0F172A",
//     letterSpacing: -0.3,
//   },
//   subtitle: {
//     fontSize: 12,
//     color: "#64748B",
//     marginTop: 2,
//   },

//   // Map Canvas
//   mapContainer: {
//     flex: 1,
//     position: "relative",
//   },
//   map: {
//     flex: 1,
//   },
//   customMarkerContainer: {
//     alignItems: "center",
//     justifyContent: "center",
//   },
//   markerBadge: {
//     backgroundColor: "#FFFFFF",
//     borderRadius: 20,
//     padding: 4,
//     shadowColor: "#000",
//     shadowOffset: { width: 0, height: 3 },
//     shadowOpacity: 0.2,
//     shadowRadius: 5,
//     elevation: 5,
//   },
//   markerPinPulse: {
//     width: 8,
//     height: 8,
//     borderRadius: 4,
//     backgroundColor: "#EF4444",
//     marginTop: 2,
//   },

//   // Floating Instruction Badge
//   instructionBadge: {
//     position: "absolute",
//     top: 14,
//     alignSelf: "center",
//     flexDirection: "row",
//     alignItems: "center",
//     backgroundColor: "rgba(255, 255, 255, 0.92)",
//     paddingHorizontal: 14,
//     paddingVertical: 8,
//     borderRadius: 20,
//     gap: 6,
//     borderWidth: 1,
//     borderColor: "#E2E8F0",
//     shadowColor: "#000",
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.08,
//     shadowRadius: 4,
//     elevation: 3,
//   },
//   instructionText: {
//     fontSize: 12,
//     fontWeight: "600",
//     color: "#334155",
//   },

//   // Bottom Card & Action Button
//   bottomCard: {
//     backgroundColor: "#FFFFFF",
//     borderTopLeftRadius: 20,
//     borderTopRightRadius: 20,
//     paddingHorizontal: 20,
//     paddingTop: 16,
//     paddingBottom: Platform.OS === "ios" ? 20 : 16,
//     borderTopWidth: 1,
//     borderTopColor: "#E2E8F0",
//     shadowColor: "#0F172A",
//     shadowOffset: { width: 0, height: -4 },
//     shadowOpacity: 0.06,
//     shadowRadius: 10,
//     elevation: 8,
//   },
//   coordsRow: {
//     flexDirection: "row",
//     gap: 12,
//     marginBottom: 14,
//   },
//   coordChip: {
//     flex: 1,
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "space-between",
//     backgroundColor: "#F8FAFC",
//     borderRadius: 10,
//     paddingHorizontal: 12,
//     paddingVertical: 8,
//     borderWidth: 1,
//     borderColor: "#E2E8F0",
//   },
//   coordLabel: {
//     fontSize: 11,
//     fontWeight: "700",
//     color: "#64748B",
//   },
//   coordValue: {
//     fontSize: 13,
//     fontWeight: "700",
//     color: PRIMARY_COLOR,
//   },
//   confirmBtn: {
//     backgroundColor: PRIMARY_COLOR,
//     borderRadius: 12,
//     height: 50,
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "center",
//     gap: 8,
//     shadowColor: PRIMARY_COLOR,
//     shadowOffset: { width: 0, height: 4 },
//     shadowOpacity: 0.25,
//     shadowRadius: 8,
//     elevation: 4,
//   },
//   confirmBtnDisabled: {
//     opacity: 0.7,
//   },
//   confirmBtnText: {
//     color: "#FFFFFF",
//     fontSize: 15,
//     fontWeight: "700",
//   },
// });
