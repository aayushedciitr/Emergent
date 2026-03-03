import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  Share,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../contexts/AuthContext';
import { colors, shadows } from '../../utils/colors';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import Constants from 'expo-constants';
import * as Haptics from 'expo-haptics';
import * as Clipboard from 'expo-clipboard';
import { SvgUri } from 'react-native-svg';

const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL || 'https://edu-rewards-store.preview.emergentagent.com';

export default function DiscountDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { user, token, refreshUser } = useAuth();
  const [discount, setDiscount] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isFavorited, setIsFavorited] = useState(false);
  const [promoRevealed, setPromoRevealed] = useState(false);

  useEffect(() => {
    loadDiscount();
  }, [id]);

  const loadDiscount = async () => {
    try {
      const response = await axios.get(`${BACKEND_URL}/api/discounts/${id}`);
      setDiscount(response.data);

      // Check if favorited
      if (token) {
        const favResponse = await axios.get(`${BACKEND_URL}/api/user/favorites`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setIsFavorited(
          favResponse.data.some((f: any) => f.discount_id === id)
        );
      }

      // Record view
      if (token) {
        try {
          await axios.post(
            `${BACKEND_URL}/api/gamification/view-offer/${id}`,
            {},
            { headers: { Authorization: `Bearer ${token}` } }
          );
          await refreshUser();
        } catch (error) {
          // Silently fail if already viewed
        }
      }
    } catch (error) {
      console.error('Failed to load discount:', error);
      Alert.alert('Error', 'Failed to load discount details');
    } finally {
      setLoading(false);
    }
  };

  const handleFavorite = async () => {
    if (!token) {
      Alert.alert('Login Required', 'Please login to save favorites');
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    try {
      if (isFavorited) {
        await axios.delete(`${BACKEND_URL}/api/user/favorites/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setIsFavorited(false);
      } else {
        await axios.post(
          `${BACKEND_URL}/api/user/favorites/${id}`,
          {},
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setIsFavorited(true);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update favorites');
    }
  };

  const handleRevealPromo = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setPromoRevealed(true);

    // Record promo code usage
    if (token && discount) {
      try {
        await axios.post(
          `${BACKEND_URL}/api/gamification/use-offer/${id}`,
          {},
          { headers: { Authorization: `Bearer ${token}` } }
        );
        await refreshUser();
        Alert.alert(
          'Points Earned! 🎉',
          `You earned ${discount.points_reward} points for using this offer!`
        );
      } catch (error) {
        console.error('Failed to record offer usage:', error);
      }
    }
  };

  const handleCopyPromo = async () => {
    if (discount?.promo_code) {
      await Clipboard.setStringAsync(discount.promo_code);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Copied!', 'Promo code copied to clipboard');
    }
  };

  const handleShare = async () => {
    if (!discount) return;

    try {
      await Share.share({
        message: `Check out this student discount: ${discount.discount_percentage}% off at ${discount.brand_name}! 🎉`,
      });
    } catch (error) {
      console.error('Share error:', error);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!discount) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorText}>Discount not found</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <View style={styles.headerActions}>
            <TouchableOpacity style={styles.iconButton} onPress={handleShare}>
              <Ionicons name="share-outline" size={24} color={colors.text} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconButton} onPress={handleFavorite}>
              <Ionicons
                name={isFavorited ? 'heart' : 'heart-outline'}
                size={24}
                color={isFavorited ? colors.error : colors.text}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Brand Logo & Info */}
        <View style={styles.brandSection}>
          <View style={styles.logoContainer}>
            {discount.brand_logo.startsWith('http') ? (
              discount.brand_logo.includes('.svg') || discount.brand_logo.includes('simpleicons') ? (
                <SvgUri
                  uri={discount.brand_logo}
                  width={70}
                  height={70}
                />
              ) : (
                <Image source={{ uri: discount.brand_logo }} style={styles.logo} />
              )
            ) : (
              <View style={styles.logoPlaceholder}>
                <Ionicons name="pricetag" size={40} color={colors.primary} />
              </View>
            )}
          </View>
          <Text style={styles.brandName}>{discount.brand_name}</Text>
          <Text style={styles.category}>{discount.category}</Text>
        </View>

        {/* Discount Badge */}
        <View style={styles.discountSection}>
          <LinearGradient colors={colors.gradient2} style={styles.discountGradient}>
            <Text style={styles.discountPercentage}>{discount.discount_percentage}%</Text>
            <Text style={styles.discountLabel}>STUDENT DISCOUNT</Text>
          </LinearGradient>
        </View>

        {/* Description */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Description</Text>
          <Text style={styles.description}>{discount.description}</Text>
        </View>

        {/* Terms */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Terms & Conditions</Text>
          <Text style={styles.terms}>{discount.terms}</Text>
          <Text style={styles.validity}>Valid until: {discount.valid_until}</Text>
        </View>

        {/* Points Reward */}
        <View style={styles.pointsSection}>
          <Ionicons name="trophy" size={24} color={colors.warning} />
          <Text style={styles.pointsText}>
            Earn {discount.points_reward} points when you use this offer
          </Text>
        </View>
      </ScrollView>

      {/* Bottom Action */}
      <View style={styles.bottomAction}>
        {!promoRevealed ? (
          <TouchableOpacity style={styles.button} onPress={handleRevealPromo}>
            <LinearGradient
              colors={colors.gradient1}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.buttonGradient}
            >
              <Ionicons name="eye-outline" size={24} color={colors.text} />
              <Text style={styles.buttonText}>Reveal Promo Code</Text>
            </LinearGradient>
          </TouchableOpacity>
        ) : (
          <View style={styles.promoContainer}>
            <View style={styles.promoBox}>
              <Text style={styles.promoLabel}>PROMO CODE</Text>
              <Text style={styles.promoCode}>{discount.promo_code}</Text>
            </View>
            <TouchableOpacity style={styles.copyButton} onPress={handleCopyPromo}>
              <Ionicons name="copy-outline" size={24} color={colors.primary} />
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  errorText: {
    color: colors.textSecondary,
    fontSize: 16,
  },
  content: {
    paddingBottom: 120,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerActions: {
    flexDirection: 'row',
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  brandSection: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  logoContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    ...shadows.medium,
  },
  logo: {
    width: 70,
    height: 70,
    resizeMode: 'contain',
  },
  logoPlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 4,
  },
  category: {
    fontSize: 16,
    color: colors.textSecondary,
  },
  discountSection: {
    marginHorizontal: 16,
    marginBottom: 24,
    borderRadius: 20,
    overflow: 'hidden',
  },
  discountGradient: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  discountPercentage: {
    fontSize: 72,
    fontWeight: 'bold',
    color: colors.text,
  },
  discountLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
    letterSpacing: 2,
    marginTop: 8,
  },
  section: {
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 12,
  },
  description: {
    fontSize: 16,
    color: colors.textSecondary,
    lineHeight: 24,
  },
  terms: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 22,
    marginBottom: 12,
  },
  validity: {
    fontSize: 14,
    color: colors.textMuted,
    fontStyle: 'italic',
  },
  pointsSection: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    marginHorizontal: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pointsText: {
    flex: 1,
    fontSize: 14,
    color: colors.textSecondary,
    marginLeft: 12,
    fontWeight: '600',
  },
  bottomAction: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    padding: 16,
    paddingBottom: 32,
  },
  button: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  buttonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
  },
  buttonText: {
    color: colors.text,
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 12,
  },
  promoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  promoBox: {
    flex: 1,
    backgroundColor: colors.surfaceLight,
    padding: 16,
    borderRadius: 12,
    marginRight: 12,
  },
  promoLabel: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '600',
    marginBottom: 6,
  },
  promoCode: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.primary,
    letterSpacing: 2,
  },
  copyButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.primary,
  },
});
