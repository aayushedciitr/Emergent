import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '../../utils/colors';
import { Ionicons } from '@expo/vector-icons';
import DiscountCard from '../../components/DiscountCard';
import axios from 'axios';
import Constants from 'expo-constants';
import { useAuth } from '../../contexts/AuthContext';

const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;

export default function ExploreScreen() {
  const router = useRouter();
  const { token } = useAuth();
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [discounts, setDiscounts] = useState([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    loadDiscounts();
  }, [selectedCategory]);

  const loadData = async () => {
    try {
      const [categoriesRes, favoritesRes] = await Promise.all([
        axios.get(`${BACKEND_URL}/api/discounts/categories`),
        token
          ? axios.get(`${BACKEND_URL}/api/user/favorites`, {
              headers: { Authorization: `Bearer ${token}` },
            })
          : Promise.resolve({ data: [] }),
      ]);

      setCategories(categoriesRes.data);
      setFavorites(favoritesRes.data.map((f: any) => f.discount_id));
      await loadDiscounts();
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadDiscounts = async () => {
    try {
      const url = selectedCategory
        ? `${BACKEND_URL}/api/discounts?category=${encodeURIComponent(selectedCategory)}`
        : `${BACKEND_URL}/api/discounts`;
      const response = await axios.get(url);
      setDiscounts(response.data);
    } catch (error) {
      console.error('Failed to load discounts:', error);
    }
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

  const getCategoryIcon = (category: string) => {
    const icons: { [key: string]: any } = {
      'Tech & Software': 'laptop-outline',
      'Fashion': 'shirt-outline',
      'Electronics': 'phone-portrait-outline',
      'Food & Dining': 'restaurant-outline',
      'Education': 'school-outline',
      'Travel': 'airplane-outline',
    };
    return icons[category] || 'pricetag-outline';
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Explore Categories</Text>
        <Text style={styles.subtitle}>Browse discounts by category</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.categoriesScroll}
        contentContainerStyle={styles.categoriesContent}
      >
        <TouchableOpacity
          style={[
            styles.categoryChip,
            !selectedCategory && styles.categoryChipActive,
          ]}
          onPress={() => setSelectedCategory(null)}
        >
          <Ionicons
            name="apps-outline"
            size={20}
            color={!selectedCategory ? colors.text : colors.textSecondary}
          />
          <Text
            style={[
              styles.categoryText,
              !selectedCategory && styles.categoryTextActive,
            ]}
            numberOfLines={1}
          >
            All
          </Text>
        </TouchableOpacity>

        {categories.map((category: string) => (
          <TouchableOpacity
            key={category}
            style={[
              styles.categoryChip,
              selectedCategory === category && styles.categoryChipActive,
            ]}
            onPress={() => setSelectedCategory(category)}
          >
            <Ionicons
              name={getCategoryIcon(category)}
              size={20}
              color={selectedCategory === category ? colors.text : colors.textSecondary}
            />
            <Text
              style={[
                styles.categoryText,
                selectedCategory === category && styles.categoryTextActive,
              ]}
              numberOfLines={1}
            >
              {category}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <FlatList
        data={discounts}
        keyExtractor={(item: any) => item.discount_id}
        renderItem={({ item }) => (
          <DiscountCard
            discount={item}
            onPress={() => router.push(`/discount/${item.discount_id}`)}
            onFavorite={() => handleFavorite(item.discount_id)}
            isFavorited={favorites.includes(item.discount_id)}
          />
        )}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="file-tray-outline" size={60} color={colors.textMuted} />
            <Text style={styles.emptyText}>No discounts in this category</Text>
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
  categoriesScroll: {
    marginBottom: 16,
  },
  categoriesContent: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 24,
    marginRight: 12,
    borderWidth: 1,
    borderColor: colors.border,
    flexShrink: 0,
  },
  categoryChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
    marginLeft: 8,
  },
  categoryTextActive: {
    color: colors.text,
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
