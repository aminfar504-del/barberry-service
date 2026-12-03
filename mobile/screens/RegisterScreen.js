import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { authAPI, errorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import styles from './styles';

const USER_TYPES = [
  { value: 'customer', label: 'مشتری' },
  { value: 'driver', label: 'راننده' },
];

export default function RegisterScreen({ navigation }) {
  const { signIn } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', user_type: 'customer' });
  const [loading, setLoading] = useState(false);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  const handleRegister = async () => {
    if (!form.name || !form.email || !form.phone || !form.password) {
      Alert.alert('خطا', 'همه فیلدها را پر کنید');
      return;
    }
    if (form.password.length < 8) {
      Alert.alert('خطا', 'رمز عبور باید حداقل ۸ کاراکتر باشد');
      return;
    }
    setLoading(true);
    try {
      const { data } = await authAPI.register(form);
      await signIn(data.token, data.user);
    } catch (error) {
      Alert.alert('خطا', errorMessage(error, 'خطا در ثبت نام'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.centered} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>ثبت نام</Text>
        <Text style={styles.label}>نام و نام خانوادگی</Text>
        <TextInput style={styles.input} value={form.name} onChangeText={set('name')} />
        <Text style={styles.label}>ایمیل</Text>
        <TextInput
          style={[styles.input, styles.ltr]}
          value={form.email}
          onChangeText={set('email')}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <Text style={styles.label}>شماره موبایل</Text>
        <TextInput style={[styles.input, styles.ltr]} value={form.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
        <Text style={styles.label}>رمز عبور</Text>
        <TextInput style={[styles.input, styles.ltr]} value={form.password} onChangeText={set('password')} secureTextEntry />
        <Text style={styles.label}>نوع حساب</Text>
        <View style={styles.chips}>
          {USER_TYPES.map((t) => {
            const active = form.user_type === t.value;
            return (
              <TouchableOpacity key={t.value} style={[styles.chip, active && styles.chipActive]} onPress={() => set('user_type')(t.value)}>
                <Text style={active ? styles.chipTextActive : styles.chipText}>{t.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <TouchableOpacity style={[styles.button, loading && styles.disabled]} onPress={handleRegister} disabled={loading}>
          <Text style={styles.buttonText}>{loading ? 'در حال ثبت...' : 'ثبت نام'}</Text>
        </TouchableOpacity>
        <Text style={styles.link} onPress={() => navigation.goBack()}>
          حساب دارید؟ ورود
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
