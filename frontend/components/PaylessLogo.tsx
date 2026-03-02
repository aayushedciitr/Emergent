import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '../utils/colors';
import Svg, { Path } from 'react-native-svg';

interface PaylessLogoProps {
  size?: 'small' | 'medium' | 'large';
  showText?: boolean;
}

export default function PaylessLogo({ size = 'medium', showText = true }: PaylessLogoProps) {
  const dimensions = {
    small: { icon: 40, text: 20, container: 80 },
    medium: { icon: 60, text: 28, container: 120 },
    large: { icon: 80, text: 36, container: 160 },
  };

  const { icon, text, container } = dimensions[size];

  return (
    <View style={styles.container}>
      <View style={[styles.iconContainer, { width: container, height: container }]}>
        <LinearGradient
          colors={colors.gradient1}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.gradient, { borderRadius: container / 2 }]}
        >
          {/* Minimal Price Tag Icon */}
          <Svg width={icon} height={icon} viewBox="0 0 24 24" fill="none">
            {/* Price tag outline */}
            <Path
              d="M12.5 2L3 11.5L12.5 21L22 11.5L12.5 2Z"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* "P" letter inside */}
            <Path
              d="M10 8H13C14.1 8 15 8.9 15 10C15 11.1 14.1 12 13 12H10V8ZM10 12V15"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Small circle/hole */}
            <Path
              d="M17 7C17 7.55 16.55 8 16 8C15.45 8 15 7.55 15 7C15 6.45 15.45 6 16 6C16.55 6 17 6.45 17 7Z"
              fill="white"
            />
          </Svg>
        </LinearGradient>
      </View>
      {showText && (
        <View style={styles.textContainer}>
          <Text style={[styles.text, { fontSize: text }]}>Payless</Text>
          <View style={styles.underline}>
            <LinearGradient
              colors={colors.gradient1}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.underlineGradient}
            />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  iconContainer: {
    marginBottom: 16,
  },
  gradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  textContainer: {
    alignItems: 'center',
  },
  text: {
    fontWeight: 'bold',
    color: colors.text,
    letterSpacing: 1,
  },
  underline: {
    width: '100%',
    height: 3,
    marginTop: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  underlineGradient: {
    width: '100%',
    height: '100%',
  },
});
