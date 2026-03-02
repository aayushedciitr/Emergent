import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../contexts/AuthContext';
import { colors } from '../../utils/colors';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import axios from 'axios';
import Constants from 'expo-constants';

const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;

export default function StudentVerificationScreen() {
  const router = useRouter();
  const { token, updateUser } = useAuth();
  const [eduEmail, setEduEmail] = useState('');
  const [studentIdImage, setStudentIdImage] = useState('');
  const [loading, setLoading] = useState(false);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.5,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      setStudentIdImage(`data:image/jpeg;base64,${result.assets[0].base64}`);
    }
  };

  const handleSubmit = async () => {
    if (!eduEmail || !studentIdImage) {
      Alert.alert('Error', 'Please provide both your .edu email and student ID');
      return;
    }

    if (!eduEmail.endsWith('.edu')) {
      Alert.alert('Error', 'Please use a valid .edu email address');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(
        `${BACKEND_URL}/api/auth/verify-student`,
        {
          student_id_image: studentIdImage,
          edu_email: eduEmail,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      updateUser({ verified: true, points: response.data.points_earned });
      Alert.alert(
        'Success!',
        `Verification submitted! You earned ${response.data.points_earned} points! 🎉`,
        [
          {
            text: 'Continue',
            onPress: () => router.replace('/(tabs)/home'),
          },
        ]
      );
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = () => {
    Alert.alert(
      'Skip Verification?',
      'You can verify your student status later from your profile',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Skip',
          onPress: () => router.replace('/(tabs)/home'),
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Ionicons name="school" size={60} color={colors.primary} />
        <Text style={styles.title}>Verify Student Status</Text>
        <Text style={styles.subtitle}>
          Get verified to access exclusive student discounts
        </Text>
      </View>

      <View style={styles.form}>
        <View style={styles.section}>
          <Text style={styles.label}>Educational Email (.edu)</Text>
          <View style={styles.inputContainer}>
            <Ionicons
              name="mail-outline"
              size={20}
              color={colors.textSecondary}
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.input}
              placeholder="student@university.edu"
              placeholderTextColor={colors.textMuted}
              value={eduEmail}
              onChangeText={setEduEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Student ID Card</Text>
          <TouchableOpacity style={styles.uploadButton} onPress={pickImage}>
            {studentIdImage ? (
              <View style={styles.uploadedContainer}>
                <Ionicons name="checkmark-circle" size={40} color={colors.success} />
                <Text style={styles.uploadedText}>ID Uploaded</Text>
              </View>
            ) : (
              <View style={styles.uploadContainer}>
                <Ionicons name="cloud-upload-outline" size={40} color={colors.primary} />
                <Text style={styles.uploadText}>Upload Student ID</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.infoBox}>
          <Ionicons name="shield-checkmark" size={24} color={colors.success} />
          <Text style={styles.infoText}>
            Your information is secure and will only be used for verification purposes.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.button}
          onPress={handleSubmit}
          disabled={loading}
        >
          <LinearGradient
            colors={colors.gradient1}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.buttonGradient}
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.buttonText}>Submit Verification</Text>
            )}
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
          <Text style={styles.skipText}>Skip for now</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 24,
    paddingTop: 60,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.text,
    marginTop: 16,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  form: {
    flex: 1,
  },
  section: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 12,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    color: colors.text,
    fontSize: 16,
    paddingVertical: 16,
  },
  uploadButton: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
    overflow: 'hidden',
  },
  uploadContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  uploadText: {
    color: colors.textSecondary,
    fontSize: 16,
    marginTop: 12,
  },
  uploadedContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  uploadedText: {
    color: colors.success,
    fontSize: 16,
    fontWeight: '600',
    marginTop: 12,
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  infoText: {
    flex: 1,
    color: colors.textSecondary,
    fontSize: 14,
    marginLeft: 12,
    lineHeight: 20,
  },
  button: {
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
  skipButton: {
    alignItems: 'center',
    marginTop: 16,
  },
  skipText: {
    color: colors.textSecondary,
    fontSize: 16,
  },
});
