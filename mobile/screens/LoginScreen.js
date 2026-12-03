import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, TouchableOpacity } from 'react-native';
import { authAPI, errorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import styles from './styles';

export default function LoginScreen({ navigation }) {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('خطا', 'ایمیل و رمز عبور را وارد کنید');
      return;
    }
    setLoading(true);
    try {
      const { data } = await authAPI.login({ email, password });
      await signIn(data.token, data.user);
    } catch (error) {
      Alert.alert('خطا', errorMessage(error, 'خطا در ورود'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.centered} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>ورود به باربری</Text>
        <Text style={styles.label}>ایمیل</Text>
        <TextInput
          style={[styles.input, styles.ltr]}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
        />
        <Text style={styles.label}>رمز عبور</Text>
        <TextInput style={[styles.input, styles.ltr]} value={password} onChangeText={setPassword} secureTextEntry />
        <TouchableOpacity style={[styles.button, loading && styles.disabled]} onPress={handleLogin} disabled={loading}>
          <Text style={styles.buttonText}>{loading ? 'در حال ورود...' : 'ورود'}</Text>
        </TouchableOpacity>
        <Text style={styles.link} onPress={() => navigation.navigate('Register')}>
          حساب ندارید؟ ثبت نام
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
