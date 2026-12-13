import AsyncStorage from '@react-native-async-storage/async-storage';

const prefix = '@lokaniti/';

// Keep persistence local and namespaced. Errors propagate to the calling feature.
export const storage = {
  getItem: (key: string): Promise<string | null> => AsyncStorage.getItem(`${prefix}${key}`),
  setItem: (key: string, value: string): Promise<void> => AsyncStorage.setItem(`${prefix}${key}`, value),
  removeItem: (key: string): Promise<void> => AsyncStorage.removeItem(`${prefix}${key}`),
};
