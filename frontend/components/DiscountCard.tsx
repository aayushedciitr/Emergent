import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, shadows } from '../utils/colors';
import * as Haptics from 'expo-haptics';
import { SvgUri } from 'react-native-svg';

interface DiscountCardProps {
  discount: {
    discount_id: string;
    brand_name: string;
    brand_logo: string;
    category: string;
    discount_percentage: number;
    description: string;
    points_reward: number;
  };
  onPress: () => void;
  onFavorite?: () => void;
  isFavorited?: boolean;
}

export default function DiscountCard({
  discount,
  onPress,
  onFavorite,
  isFavorited = false,
}: DiscountCardProps) {
  const handleFavorite = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onFavorite?.();
  };

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onPress();
  };

  return (
    <TouchableOpacity style={styles.container} onPress={handlePress} activeOpacity={0.9}>
      <LinearGradient
        colors={['rgba(99, 102, 241, 0.1)', 'rgba(139, 92, 246, 0.05)']}
        style={styles.gradient}
      >
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            {discount.brand_logo.startsWith('http') ? (
              discount.brand_logo.includes('.svg') || discount.brand_logo.includes('simpleicons') ? (
                <SvgUri
                  uri={discount.brand_logo}
                  width={40}
                  height={40}
                />
              ) : (
                <Image source={{ uri: discount.brand_logo }} style={styles.logo} />
              )
            ) : (
              <View style={styles.logoPlaceholder}>
                <Ionicons name="pricetag" size={24} color={colors.primary} />
              </View>
            )}
          </View>
          {onFavorite && (
            <TouchableOpacity onPress={handleFavorite} style={styles.favoriteButton}>
              <Ionicons
                name={isFavorited ? 'heart' : 'heart-outline'}
                size={24}
                color={isFavorited ? colors.error : colors.textSecondary}
              />
            </TouchableOpacity>
          )}
        </View>

        <Text style={styles.brandName}>{discount.brand_name}</Text>
        <Text style={styles.category}>{discount.category}</Text>

        <View style={styles.discountBadge}>
          <LinearGradient colors={colors.gradient1} style={styles.badgeGradient}>
            <Text style={styles.discountText}>{discount.discount_percentage}% OFF</Text>
          </LinearGradient>
        </View>

        <Text style={styles.description} numberOfLines={2}>
          {discount.description}
        </Text>

        <View style={styles.footer}>
          <View style={styles.pointsContainer}>
            <Ionicons name="trophy" size={16} color={colors.warning} />
            <Text style={styles.pointsText}>{discount.points_reward} points</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 16,
    overflow: 'hidden',
    ...shadows.medium,
  },
  gradient: {
    padding: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  logoContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  logo: {
    width: 40,
    height: 40,
    resizeMode: 'contain',
  },
  logoPlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  favoriteButton: {
    padding: 4,
  },
  brandName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 4,
  },
  category: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 12,
  },
  discountBadge: {
    alignSelf: 'flex-start',
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 12,
  },
  badgeGradient: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  discountText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
  },
  description: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: 12,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  pointsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pointsText: {
    fontSize: 14,
    color: colors.textSecondary,
    marginLeft: 6,
    fontWeight: '600',
  },
});
