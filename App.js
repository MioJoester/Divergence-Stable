import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  StatusBar,
  ScrollView,
  TextInput,
  Image,
} from "react-native";
import Svg, { Path, Circle } from "react-native-svg";

/* ===================== MAP CONFIG ===================== */

const MAP_SOURCE = {
  uri: "https://task-stalker.vercel.app/asset/New_WM.jpg",
};

/* ===================== APP ===================== */

export default function App() {
  const [tab, setTab] = useState("status");

  // ===== City / Map =====
  const [city, setCity] = useState("NEW YORK");
  const [coords, setCoords] = useState({ lat: 40.7128, lon: -74.006 });

  // ===== API DATA (SEARCH TAB ONLY) =====
  const [temp, setTemp] = useState(null);
  const [aqi, setAqi] = useState(null);
  const [weatherCode, setWeatherCode] = useState(null);

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchCityData(city);
  }, [city]);

  async function fetchCityData(cityName) {
    try {
      setLoading(true);

      const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${cityName}`
      );
      const geoData = await geoRes.json();
      if (!geoData.results) return;

      const { latitude, longitude, name } = geoData.results[0];
      setCoords({ lat: latitude, lon: longitude });
      setCity(name.toUpperCase());

      const weatherRes = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true`
      );
      const weatherData = await weatherRes.json();

      const aqiRes = await fetch(
        `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitude}&longitude=${longitude}&current=us_aqi`
      );
      const aqiData = await aqiRes.json();

      setTemp(weatherData.current_weather.temperature);
      setWeatherCode(weatherData.current_weather.weathercode);
      setAqi(aqiData.current.us_aqi);

      setLoading(false);
    } catch (err) {
      console.error(err);
    }
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <ScrollView>
        <TerminalPanel>

          {tab === "status" && <StatusConsole />}

          {tab === "search" && (
            <SearchConsole
              city={city}
              coords={coords}
              temp={temp}
              aqi={aqi}
              code={weatherCode}
              loading={loading}
              onSelectCity={setCity}
            />
          )}

          {tab === "docs" && <DocsConsole />}

        </TerminalPanel>
      </ScrollView>

      <View style={styles.commandBar}>
        <Command label="STATUS" active={tab === "status"} onPress={() => setTab("status")} />
        <Command label="SEARCH" active={tab === "search"} onPress={() => setTab("search")} />
        <Command label="DOCS" active={tab === "docs"} onPress={() => setTab("docs")} />
      </View>
    </View>
  );
}

/* ===================== STATUS (ESP32 ONLY) ===================== */

function StatusConsole() {
  return (
    <View>
      <Line text="ESP32 SYSTEM STATUS" />
      <Spacer />

      <Row icon={<ChipIcon />} label="MCU" value="ESP32 ONLINE" />
      <Row icon={<TempIcon />} label="TEMP SENSOR" value="WAITING FOR DATA" />
      <Row icon={<AqiIcon />} label="AIR SENSOR" value="WAITING FOR DATA" />
      <Row icon={<LightIcon />} label="LIGHT SENSOR" value="WAITING FOR DATA" />
      <Row icon={<DivergenceIcon />} label="DIVERGENCE" value="1.00000" />

      <Spacer />
      <Line text="DATA SOURCE: ESP32 (NOT CONNECTED)" />
    </View>
  );
}

/* ===================== SEARCH ===================== */

function SearchConsole({
  city,
  coords,
  temp,
  aqi,
  code,
  loading,
  onSelectCity,
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);

  async function searchCity() {
    if (!query) return;
    const res = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${query}`
    );
    const data = await res.json();
    setResults(data.results || []);
  }

  return (
    <View>
      <Line text="SEARCH MODE" />
      <Spacer />

      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="TYPE CITY NAME"
        placeholderTextColor="#004422"
        style={styles.input}
      />

      <TouchableOpacity onPress={searchCity}>
        <Text style={styles.command}>[ SEARCH ]</Text>
      </TouchableOpacity>

      {results.map((item, i) => (
        <TouchableOpacity
          key={i}
          onPress={() => {
            onSelectCity(item.name.toUpperCase());
            setQuery("");
            setResults([]);
          }}
        >
          <Text style={styles.text}>
            {"   "}→ {item.name.toUpperCase()}, {item.country}
          </Text>
        </TouchableOpacity>
      ))}

      <Spacer />
      <Line text="WORLD MAP" />
      <WorldMap coords={coords} />

      <Spacer />
      <Line text="LOCATION DATA (API)" />

      {loading ? (
        <Text style={styles.text}>   LOADING DATA...</Text>
      ) : (
        <>
          <Row icon={<WeatherIcon />} label="WEATHER" value={getWeatherText(code)} />
          <Row icon={<TempIcon />} label="TEMPERATURE" value={`${temp} C`} />
          <Row icon={<AqiIcon />} label="AQI" value={aqi} />
        </>
      )}
    </View>
  );
}

/* ===================== WORLD MAP (RESPONSIVE) ===================== */

function WorldMap({ coords }) {
  const [size, setSize] = useState({ width: 0, height: 0 });

  const lat = Math.max(-90, Math.min(90, coords.lat));
  const lon = Math.max(-180, Math.min(180, coords.lon));

  const x = size.width ? ((lon + 180) / 360) * size.width : 0;
  const y = size.height ? ((90 - lat) / 180) * size.height : 0;

  return (
    <View
      style={styles.mapBox}
      onLayout={(e) => {
        const width = e.nativeEvent.layout.width;
        setSize({ width, height: width / 2 });
      }}
    >
      <Image
        source={MAP_SOURCE}
        style={{ width: "100%", height: size.height }}
        resizeMode="contain"
      />

      {size.width > 0 && (
        <Svg
          width={size.width}
          height={size.height}
          style={{ position: "absolute", top: 0, left: 0 }}
        >
          <Circle cx={x} cy={y} r="5" fill="#00ff88" />
        </Svg>
      )}
    </View>
  );
}

/* ===================== DOCS ===================== */

function DocsConsole() {
  return (
     <View>
      <Line text="HARDWARE MANUAL LOADED" />
      <Spacer />
      <Line text="ESP32 module" />
      <Line text="LDR Arduino Light sensor" />
      <Line text="MQ-135 gas-air quality sensor" />
      <Line text="DHT-11 Temperature/Humidity Sensor" />
      <Line text="Sound sensor" />
      <Line text="ATORSE 8-bit LED 8-bit Digital Display" />
      <Line text="2.4 inch spi TFT Display" />

      <Spacer />
      <Spacer />
      <Spacer />

      <Line text="The ESP32, developed by Espressif Systems, is a low-cost, low-power System-on-Chip (SoC) with integrated Wi-Fi and Bluetooth capabilities, making it a versatile choice for a wide range of connected applications. It is widely used in IoT, home automation, wearables, and industrial control systems due to its rich feature set and flexibility" />

      <Spacer />
      <Spacer />
      <Spacer />

       <Line text="Light Dependent Resistor: A passive electronic component that changes its resistance based on light intensity. It decreases resistance as light increases, commonly used in light-sensing applications." />

      <Spacer />
      <Spacer />
      <Spacer />

       <Line text="The MQ-135 gas sensor is an air quality sensor used to detect a variety of harmful gases, including ammonia, nitrogen oxide, benzene, smoke, and carbon dioxide. It operates at a voltage of 5V and consumes about 150mA of current. The sensor is commonly used in environmental monitoring systems and IoT applications to measure air quality. It provides output in both digital and analog formats, making it versatile for various applications" />

      <Spacer />
      <Spacer />
      <Spacer />

       <Line text="The DHT11 is a widely used temperature and humidity sensor that measures temperature in the range of 0 to 50 °C and relative humidity from 20 to 90% RH. It utilizes a single-wire digital interface to output the data, making it easy to connect to microcontrollers like Arduino. The sensor is ideal for educational projects due to its low cost and simplicity, allowing beginners to learn about environmental sensing. For programming, detailed tutorials are available to help users integrate the DHT11 with Arduino." />

      <Spacer />
      <Spacer />
      <Spacer />

       <Line text="A sound sensor is a device that detects sound signals, such as voice, claps, or knocks, and converts them into electrical signals. It typically consists of a diaphragm that vibrates in response to sound waves, along with components like a capacitive microphone, peak detector, and amplifier. Sound sensors can measure sound intensity and are used in various applications, from simple clap switches to complex audio recording systems." />

        <Spacer />
      <Spacer />
      <Spacer />

       <Line text="The ATORSE 8 bit LED is a versatile digital display module that can be used in various applications, including DIY projects, educational tools, and industrial displays. It features an 8-bit digital tube display, which allows for easy and efficient control of multiple LED displays. The module is compatible with microcontrollers and can be used to create interactive displays that respond to user inputs. The ATORSE 8 bit LED is a valuable addition for anyone looking to enhance their projects with digital display capabilities." />

        <Spacer />
      <Spacer />
      <Spacer />

       <Line text="The 2.4 inch SPI TFT display is a compact and versatile display module that is widely used in various applications. It features a 240x320 resolution, which is ideal for cost-effective embedded GUIs and status displays. The display is built on a TN panel with a 6 o’clock viewing direction, making it suitable for applications where the screen is typically viewed from above or straight-on. The module supports a 40-pin SPI/RGB interface and includes the ILI9341V driver IC, which helps shorten development time and simplify hardware design." />

      <Spacer />

      <Line text="END OF HARDWARE MANUAL"/>
      
    </View>
  );
}

/* ===================== TERMINAL HELPERS ===================== */

function TerminalPanel({ children }) {
  return <View style={styles.panel}>{children}</View>;
}

function Line({ text }) {
  return <Text style={styles.text}>{"> "}{text}</Text>;
}

function Row({ icon, label, value }) {
  return (
    <View style={styles.row}>
      {icon}
      <Text style={styles.text}> {label.padEnd(12)} : {value}</Text>
    </View>
  );
}

function Spacer() {
  return <Text style={styles.text}> </Text>;
}

function Command({ label, active, onPress }) {
  return (
    <TouchableOpacity onPress={onPress}>
      <Text style={[styles.command, active && styles.active]}>
        [{label}]
      </Text>
    </TouchableOpacity>
  );
}

/* ===================== WEATHER ===================== */

function getWeatherText(code) {
  if (code === 0) return "CLEAR SKY";
  if ([1, 2, 3].includes(code)) return "PARTLY CLOUDY";
  if ([45, 48].includes(code)) return "FOG";
  if ([61, 63, 65].includes(code)) return "RAIN";
  if ([71, 73, 75].includes(code)) return "SNOW";
  if ([95, 96, 99].includes(code)) return "THUNDERSTORM";
  return "UNKNOWN";
}

/* ===================== ICONS ===================== */

const BaseIcon = ({ children }) => (
  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
    {children}
  </Svg>
);

const WeatherIcon = () => <BaseIcon><Path stroke="#00ff88" strokeWidth={1.5} d="M6 18h10a4 4 0 000-8 6 6 0 00-11-1"/></BaseIcon>;
const TempIcon = () => <BaseIcon><Path stroke="#00ff88" strokeWidth={1.5} d="M10 14a2 2 0 104 0V6a2 2 0 10-4 0v8z"/></BaseIcon>;
const AqiIcon = () => <BaseIcon><Path stroke="#00ff88" strokeWidth={1.5} d="M4 14s2-2 4-2 4 2 6 2 4-2 6-2"/></BaseIcon>;
const DivergenceIcon = () => <BaseIcon><Path stroke="#00ff88" strokeWidth={1.5} d="M12 6v12M6 12h12"/></BaseIcon>;
const ChipIcon = () => <BaseIcon><Path stroke="#00ff88" strokeWidth={1.5} d="M7 7h10v10H7z"/></BaseIcon>;
const LightIcon = () => <BaseIcon><Path stroke="#00ff88" strokeWidth={1.5} d="M12 3a5 5 0 00-3 9v4h6v-4a5 5 0 00-3-9z"/></BaseIcon>;

/* ===================== STYLES ===================== */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
    paddingTop: 40,
    paddingHorizontal: 14,
  },
  panel: {
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#00ff88",
    padding: 12,
    marginBottom: 12,
  },
  mapBox: {
    width: "100%",
    backgroundColor: "#000",
    position: "relative",
  },
  text: {
    color: "#00ff88",
    fontFamily: "monospace",
    fontSize: 13,
    lineHeight: 22,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  commandBar: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingVertical: 30,
    borderTopWidth: 1,
    borderTopColor: "#003322",
  },
  command: {
    color: "#00ff88",
    fontFamily: "monospace",
    fontSize: 12,
    marginTop: 6,
  },
  active: {
    color: "#ffffff",
  },
  input: {
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#00ff88",
    color: "#00ff88",
    fontFamily: "monospace",
    padding: 6,
    marginVertical: 6,
  },
});
