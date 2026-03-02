import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../contexts/AuthContext';
import { colors } from '../../utils/colors';
import { Ionicons } from '@expo/vector-icons';
import DiscountCard from '../../components/DiscountCard';
import axios from 'axios';
import Constants from 'expo-constants';

const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;

export default function HomeScreen() {
  const router = useRouter();
  const { user, token } = useAuth();
  const [discounts, setDiscounts] = useState([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [discountsRes, favoritesRes] = await Promise.all([
        axios.get(`${BACKEND_URL}/api/discounts`),
        token
          ? axios.get(`${BACKEND_URL}/api/user/favorites`, {
              headers: { Authorization: `Bearer ${token}` },
            })
          : Promise.resolve({ data: [] }),
      ]);

      setDiscounts(discountsRes.data);
      setFavorites(favoritesRes.data.map((f: any) => f.discount_id));
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleFavorite = async (discountId: string) => {
    if (!token) {
      router.push('/(auth)/login');
      return;
    }

    const isFavorited = favorites.includes(discountId);

    try {
      if (isFavorited) {
        await axios.delete(`${BACKEND_URL}/api/user/favorites/${discountId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setFavorites(favorites.filter((id) => id !== discountId));
      } else {
        await axios.post(
          `${BACKEND_URL}/api/user/favorites/${discountId}`,
          {},
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        setFavorites([...favorites, discountId]);
      }
    } catch (error) {
      console.error('Failed to toggle favorite:', error);
    }
  };

  const filteredDiscounts = discounts.filter((discount: any) =>
    discount.brand_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    discount.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderHeader = () => (
    <View style={styles.header}>
      <View style={styles.welcomeSection}>
        <Text style={styles.greeting}>Hello, {user?.name || 'Student'}! 👋</Text>
        <Text style={styles.subtitle}>Discover exclusive student deals</Text>
      </View>

      {user && (
        <View style={styles.pointsCard}>
          <LinearGradient colors={colors.gradient1} style={styles.pointsGradient}>
            <Ionicons name="trophy" size={32} color={colors.text} />
            <View style={styles.pointsContent}>
              <Text style={styles.pointsLabel}>Your Points</Text>
              <Text style={styles.pointsValue}>{user.points || 0}</Text>
            </View>
            {user.daily_check_in_streak > 0 && (
              <View style={styles.streakBadge}>
                <Ionicons name="flame" size={16} color={colors.warning} />
                <Text style={styles.streakText}>{user.daily_check_in_streak}</Text>
              </View>
            )}
          </LinearGradient>
        </View>
      )}

      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color={colors.textSecondary} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search discounts..."
          placeholderTextColor={colors.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      <Text style={styles.sectionTitle}>All Offers</Text>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={filteredDiscounts}
        keyExtractor={(item: any) => item.discount_id}
        renderItem={({ item }) => (
          <DiscountCard
            discount={item}
            onPress={() => router.push(`/discount/${item.discount_id}`)}
            onFavorite={() => handleFavorite(item.discount_id)}
            isFavorited={favorites.includes(item.discount_id)}
          />
        )}
        ListHeaderComponent={renderHeader}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="search-outline" size={60} color={colors.textMuted} />
            <Text style={styles.emptyText}>No discounts found</Text>
          </View>
        }
      />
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
  header: {
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 16,
  },
  welcomeSection: {
    marginBottom: 20,
  },
  greeting: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary,
  },
  pointsCard: {
    marginBottom: 20,
    borderRadius: 16,
    overflow: 'hidden',
  },
  pointsGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
  },
  pointsContent: {
    flex: 1,
    marginLeft: 16,
  },
  pointsLabel: {
    fontSize: 14,
    color: colors.text,
    opacity: 0.8,
  },
  pointsValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: colors.text,
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  streakText: {
    color: colors.text,
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 4,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingHorizontal: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontSize: 16,
    paddingVertical: 14,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 8,
  },
  listContent: {
    paddingBottom: 24,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    color: colors.textSecondary,
    marginTop: 16,
  },
});
