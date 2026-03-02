import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../contexts/AuthContext';
import { colors } from '../../utils/colors';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import Constants from 'expo-constants';
import * as Haptics from 'expo-haptics';

const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;

export default function RewardsScreen() {
  const router = useRouter();
  const { user, token, refreshUser } = useAuth();
  const [checkingIn, setCheckingIn] = useState(false);

  if (!user || !token) {
    return (
      <View style={styles.container}>
        <View style={styles.authPrompt}>
          <Ionicons name="lock-closed" size={60} color={colors.textMuted} />
          <Text style={styles.authText}>Login to access rewards</Text>
          <TouchableOpacity
            style={styles.button}
            onPress={() => router.push('/(auth)/login')}
          >
            <LinearGradient colors={colors.gradient1} style={styles.buttonGradient}>
              <Text style={styles.buttonText}>Login</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const handleCheckIn = async () => {
    setCheckingIn(true);
    try {
      const response = await axios.post(
        `${BACKEND_URL}/api/gamification/check-in`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      await refreshUser();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      const { points_earned, streak, total_points, bonus_awarded } = response.data;

      Alert.alert(
        'Check-in Successful! 🎉',
        `You earned ${points_earned} points!\nCurrent Streak: ${streak} days\nTotal Points: ${total_points}${bonus_awarded ? '\n\n🔥 Bonus awarded for 7-day streak!' : ''}`,
        [{ text: 'Awesome!' }]
      );
    } catch (error: any) {
      if (error.response?.data?.message?.includes('Already checked in')) {
        Alert.alert('Already Checked In', 'Come back tomorrow for your next reward!');
      } else {
        Alert.alert('Error', 'Failed to check in. Please try again.');
      }
    } finally {
      setCheckingIn(false);
    }
  };

  const getLevel = (points: number) => {
    if (points >= 1000) return { name: 'Gold', icon: 'trophy', color: colors.warning };
    if (points >= 500) return { name: 'Silver', icon: 'medal', color: colors.textSecondary };
    return { name: 'Bronze', icon: 'ribbon', color: '#CD7F32' };
  };

  const level = getLevel(user.points);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Rewards</Text>
        <Text style={styles.subtitle}>Earn points, unlock benefits</Text>
      </View>

      {/* Points Card */}
      <View style={styles.pointsCard}>
        <LinearGradient colors={colors.gradient2} style={styles.pointsGradient}>
          <View style={styles.pointsHeader}>
            <View>
              <Text style={styles.pointsLabel}>Total Points</Text>
              <Text style={styles.pointsValue}>{user.points || 0}</Text>
            </View>
            <View style={styles.levelBadge}>
              <Ionicons name={level.icon} size={24} color={level.color} />
              <Text style={styles.levelText}>{level.name}</Text>
            </View>
          </View>
        </LinearGradient>
      </View>

      {/* Daily Check-in */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Daily Check-in</Text>
        <TouchableOpacity
          style={styles.checkInCard}
          onPress={handleCheckIn}
          disabled={checkingIn}
          activeOpacity={0.8}
        >
          <LinearGradient colors={colors.gradient1} style={styles.checkInGradient}>
            <Ionicons name="calendar" size={40} color={colors.text} />
            <View style={styles.checkInContent}>
              <Text style={styles.checkInTitle}>Check in Today</Text>
              <Text style={styles.checkInSubtitle}>Earn 10 points</Text>
            </View>
            {user.daily_check_in_streak > 0 && (
              <View style={styles.streakBadge}>
                <Ionicons name="flame" size={20} color={colors.warning} />
                <Text style={styles.streakText}>{user.daily_check_in_streak}</Text>
              </View>
            )}
          </LinearGradient>
        </TouchableOpacity>
        <Text style={styles.streakInfo}>
          🔥 Check in for 7 days straight to earn a 50-point bonus!
        </Text>
      </View>

      {/* How to Earn Points */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Ways to Earn Points</Text>
        
        <View style={styles.earnCard}>
          <View style={styles.earnIcon}>
            <Ionicons name="calendar-outline" size={24} color={colors.primary} />
          </View>
          <View style={styles.earnContent}>
            <Text style={styles.earnTitle}>Daily Check-in</Text>
            <Text style={styles.earnSubtitle}>10 points per day</Text>
          </View>
          <Text style={styles.earnPoints}>+10</Text>
        </View>

        <View style={styles.earnCard}>
          <View style={styles.earnIcon}>
            <Ionicons name="eye-outline" size={24} color={colors.primary} />
          </View>
          <View style={styles.earnContent}>
            <Text style={styles.earnTitle}>View Offers</Text>
            <Text style={styles.earnSubtitle}>1 point per offer</Text>
          </View>
          <Text style={styles.earnPoints}>+1</Text>
        </View>

        <View style={styles.earnCard}>
          <View style={styles.earnIcon}>
            <Ionicons name="pricetag-outline" size={24} color={colors.primary} />
          </View>
          <View style={styles.earnContent}>
            <Text style={styles.earnTitle}>Use Discount</Text>
            <Text style={styles.earnSubtitle}>5-20 points per offer</Text>
          </View>
          <Text style={styles.earnPoints}>+5-20</Text>
        </View>

        <View style={styles.earnCard}>
          <View style={styles.earnIcon}>
            <Ionicons name="shield-checkmark-outline" size={24} color={colors.primary} />
          </View>
          <View style={styles.earnContent}>
            <Text style={styles.earnTitle}>Verify Student Status</Text>
            <Text style={styles.earnSubtitle}>One-time bonus</Text>
          </View>
          <Text style={styles.earnPoints}>+50</Text>
        </View>

        <View style={styles.earnCard}>
          <View style={styles.earnIcon}>
            <Ionicons name="flame-outline" size={24} color={colors.warning} />
          </View>
          <View style={styles.earnContent}>
            <Text style={styles.earnTitle}>7-Day Streak</Text>
            <Text style={styles.earnSubtitle}>Weekly bonus</Text>
          </View>
          <Text style={styles.earnPoints}>+50</Text>
        </View>
      </View>

      {/* Verification Status */}
      {!user.verified && (
        <View style={styles.verificationCard}>
          <Ionicons name="alert-circle-outline" size={32} color={colors.warning} />
          <View style={styles.verificationContent}>
            <Text style={styles.verificationTitle}>Not Verified Yet</Text>
            <Text style={styles.verificationSubtitle}>
              Verify your student status to earn 50 bonus points!
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => router.push('/(auth)/student-verification')}
            style={styles.verifyButton}
          >
            <Text style={styles.verifyButtonText}>Verify</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingBottom: 24,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 16,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary,
  },
  pointsCard: {
    marginHorizontal: 16,
    marginBottom: 24,
    borderRadius: 16,
    overflow: 'hidden',
  },
  pointsGradient: {
    padding: 24,
  },
  pointsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pointsLabel: {
    fontSize: 16,
    color: colors.text,
    opacity: 0.8,
    marginBottom: 8,
  },
  pointsValue: {
    fontSize: 48,
    fontWeight: 'bold',
    color: colors.text,
  },
  levelBadge: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
  },
  levelText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: colors.text,
    marginTop: 4,
  },
  section: {
    marginBottom: 32,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 16,
  },
  checkInCard: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 12,
  },
  checkInGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
  },
  checkInContent: {
    flex: 1,
    marginLeft: 16,
  },
  checkInTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 4,
  },
  checkInSubtitle: {
    fontSize: 14,
    color: colors.text,
    opacity: 0.8,
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  streakText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
    marginLeft: 6,
  },
  streakInfo: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  earnCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  earnIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  earnContent: {
    flex: 1,
    marginLeft: 16,
  },
  earnTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  earnSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  earnPoints: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.primary,
  },
  verificationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: 16,
    marginHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.warning,
  },
  verificationContent: {
    flex: 1,
    marginLeft: 12,
  },
  verificationTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  verificationSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  verifyButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  verifyButtonText: {
    color: colors.text,
    fontWeight: 'bold',
    fontSize: 14,
  },
  authPrompt: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  authText: {
    fontSize: 18,
    color: colors.textSecondary,
    marginTop: 16,
    marginBottom: 24,
  },
  button: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
  },
  buttonGradient: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  buttonText: {
    color: colors.text,
    fontSize: 18,
    fontWeight: 'bold',
  },
});
